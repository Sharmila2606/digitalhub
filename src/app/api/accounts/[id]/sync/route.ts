import { getAuthenticatedSupabase } from "@/lib/supabase/auth-context";
import { decryptProviderCredential } from "@/lib/provider-credentials";
import { fromDatabaseRow } from "@/lib/resource-db";

type RouteContext = { params: Promise<{ id: string }> };
type JsonRecord = Record<string, unknown>;
type ImportedDomain = {
  name: string;
  registered_on: string;
  expiry_date: string | null;
  auto_renew: boolean | null;
  provider_status: string | null;
};
type ExistingDomain = {
  name: string;
  registrar: string;
  account_id: string | null;
  registered_on: string;
  expiry_date: string | null;
  auto_renew: boolean | null;
  annual_cost: number | string | null;
  currency: string | null;
  notes: string | null;
};

const domainPattern = /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const providerTimeoutMs = 20_000;

class ProviderSyncError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

function isRecord(value: unknown): value is JsonRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function dateOnly(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString().slice(0, 10);
}

async function providerJson(url: string, headers: HeadersInit) {
  const response = await fetch(url, {
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(providerTimeoutMs),
  });
  if (!response.ok) {
    const messages: Record<number, string> = {
      401: "Provider authentication failed. Check the stored API credentials.",
      403: "Provider access was forbidden. Check the API permissions.",
      429: "Provider rate limit reached. Try again later.",
    };
    throw new ProviderSyncError(
      messages[response.status] ?? "Provider request failed.",
      response.status,
    );
  }
  return response.json() as Promise<unknown>;
}

async function fetchCloudflareDomains(token: string): Promise<ImportedDomain[]> {
  const imported: ImportedDomain[] = [];
  const headers = { Authorization: `Bearer ${token}` };
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages && page <= 100) {
    const query = new URLSearchParams({ page: String(page), per_page: "50" });
    const payload = await providerJson(
      `https://api.cloudflare.com/client/v4/zones?${query}`,
      headers,
    );
    if (!isRecord(payload) || payload.success !== true || !Array.isArray(payload.result)) {
      throw new Error("Cloudflare returned an invalid zones response.");
    }
    for (const zone of payload.result) {
      if (!isRecord(zone) || typeof zone.name !== "string") continue;
      const name = zone.name.toLowerCase();
      const registeredOn = dateOnly(zone.created_on);
      if (!domainPattern.test(name) || !registeredOn) continue;
      imported.push({
        name,
        registered_on: registeredOn,
        expiry_date: null,
        auto_renew: null,
        provider_status: typeof zone.status === "string" ? zone.status : null,
      });
    }
    const resultInfo = isRecord(payload.result_info) ? payload.result_info : null;
    totalPages =
      typeof resultInfo?.total_pages === "number"
        ? resultInfo.total_pages
        : payload.result.length < 50
          ? page
          : page + 1;
    page += 1;
  }
  if (page <= totalPages) throw new Error("Cloudflare returned too many pages to sync.");
  return imported;
}

async function fetchGoDaddyDomains(
  apiKey: string,
  apiSecret: string,
): Promise<ImportedDomain[]> {
  const imported: ImportedDomain[] = [];
  const headers = { Authorization: `sso-key ${apiKey}:${apiSecret}` };
  let marker: string | undefined;
  let page = 0;

  while (page < 25) {
    const query = new URLSearchParams({ limit: "1000" });
    if (marker) query.set("marker", marker);
    const payload = await providerJson(
      `https://api.godaddy.com/v1/domains?${query}`,
      headers,
    );
    if (!Array.isArray(payload)) {
      throw new Error("GoDaddy returned an invalid domains response.");
    }
    const records = payload.filter(isRecord);
    for (const domain of records) {
      if (typeof domain.domain !== "string") continue;
      const name = domain.domain.toLowerCase();
      const registeredOn = dateOnly(domain.createdAt);
      const expiryDate = dateOnly(domain.expires);
      if (!domainPattern.test(name) || !registeredOn || !expiryDate) continue;
      imported.push({
        name,
        registered_on: registeredOn,
        expiry_date: expiryDate,
        auto_renew: typeof domain.renewAuto === "boolean" ? domain.renewAuto : null,
        provider_status: typeof domain.status === "string" ? domain.status : null,
      });
    }
    if (records.length < 1000) return imported;
    const nextMarker = records.at(-1)?.domain;
    if (typeof nextMarker !== "string" || nextMarker === marker) {
      throw new Error("GoDaddy pagination did not advance.");
    }
    marker = nextMarker;
    page += 1;
  }
  throw new Error("GoDaddy returned too many pages to sync.");
}

export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!uuidPattern.test(id)) {
    return Response.json({ message: "Invalid provider account ID." }, { status: 400 });
  }
  const { supabase, user } = await getAuthenticatedSupabase();
  if (!user) return Response.json({ message: "Authentication required." }, { status: 401 });

  const { data: account, error: accountError } = await supabase
    .from("provider_accounts")
    .select("*")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (accountError) return Response.json({ message: "Could not load provider account." }, { status: 500 });
  if (!account) return Response.json({ message: "Provider account not found." }, { status: 404 });
  if (String(account.sync_status).toLowerCase() === "syncing") {
    return Response.json({ message: "Provider sync is already in progress." }, { status: 409 });
  }
  if (String(account.connection_type).toLowerCase() !== "api") {
    return Response.json({ message: "This account is not connected by API." }, { status: 422 });
  }

  const provider = String(account.provider).toLowerCase();
  if (provider !== "cloudflare" && provider !== "godaddy") {
    return Response.json({ message: "Sync is supported for Cloudflare and GoDaddy accounts." }, { status: 422 });
  }

  let imported: ImportedDomain[];
  try {
    const { data: lockRow, error: statusError } = await supabase
      .from("provider_accounts")
      .update({ sync_status: "syncing" })
      .eq("id", id)
      .eq("owner_id", user.id)
      .neq("sync_status", "syncing")
      .select("id")
      .maybeSingle();
    if (statusError) throw new Error("Could not update sync status.");
    if (!lockRow) {
      return Response.json(
        { message: "Provider sync is already in progress." },
        { status: 409 },
      );
    }

    if (provider === "cloudflare") {
      if (typeof account.api_token !== "string" || !account.api_token) {
        throw new Error("Cloudflare API credentials are missing.");
      }
      imported = await fetchCloudflareDomains(
        decryptProviderCredential(account.api_token),
      );
    } else {
      if (
        typeof account.api_key !== "string" ||
        !account.api_key ||
        typeof account.api_secret !== "string" ||
        !account.api_secret
      ) {
        throw new Error("GoDaddy API credentials are missing.");
      }
      imported = await fetchGoDaddyDomains(
        decryptProviderCredential(account.api_key),
        decryptProviderCredential(account.api_secret),
      );
    }

    const existingByName = new Map<string, ExistingDomain>();
    for (let offset = 0; offset < imported.length; offset += 100) {
      const names = imported.slice(offset, offset + 100).map((domain) => domain.name);
      const { data: existingDomains, error: existingError } = await supabase
        .from("domains")
        .select("name, registrar, account_id, registered_on, expiry_date, auto_renew, annual_cost, currency, notes")
        .eq("owner_id", user.id)
        .in("name", names);
      if (existingError) throw new Error("Could not load existing domains.");
      for (const existing of existingDomains ?? []) {
        existingByName.set(existing.name, existing as ExistingDomain);
      }
    }

    const rows = imported.map((domain) => {
      const existing = existingByName.get(domain.name);
      const existingRegistrar = existing?.registrar?.trim();
      const preserveExistingOwnership =
        provider === "cloudflare" &&
        Boolean(existingRegistrar) &&
        (existingRegistrar ?? "").toLowerCase() !== "cloudflare";
      return {
        owner_id: user.id,
        name: domain.name,
        registrar: preserveExistingOwnership
          ? existingRegistrar
          : provider === "godaddy"
            ? "GoDaddy"
            : "Cloudflare",
        account_id: preserveExistingOwnership
          ? existing?.account_id ?? id
          : id,
        registered_on:
          existing?.registered_on || domain.registered_on,
        expiry_date:
          preserveExistingOwnership
            ? existing?.expiry_date ?? null
            : provider === "cloudflare"
              ? existing?.expiry_date ?? null
              : domain.expiry_date ?? existing?.expiry_date ?? null,
        auto_renew:
          preserveExistingOwnership
            ? existing?.auto_renew ?? null
            : provider === "cloudflare"
              ? existing?.auto_renew ?? null
              : domain.auto_renew ?? existing?.auto_renew ?? null,
        provider_status: domain.provider_status,
        annual_cost: existing?.annual_cost ?? 0,
        currency: existing?.currency ?? "USD",
        notes: existing?.notes ?? `Synced from ${account.provider} API`,
      };
    });

    const saved: JsonRecord[] = [];
    for (let offset = 0; offset < rows.length; offset += 100) {
      const { data, error } = await supabase
        .from("domains")
        .upsert(rows.slice(offset, offset + 100), { onConflict: "owner_id,name" })
        .select("*");
      if (error) throw new Error("Could not save synced domains.");
      saved.push(...(data as JsonRecord[]));
    }

    const syncedAt = new Date().toISOString();
    const { error: updateError } = await supabase
      .from("provider_accounts")
      .update({ last_synced_at: syncedAt, sync_status: "synced" })
      .eq("id", id)
      .eq("owner_id", user.id);
    if (updateError) throw new Error("Could not save sync status.");

    return Response.json({
      syncedCount: saved.length,
      domains: saved.map((domain) => fromDatabaseRow("domain", domain)),
    });
  } catch (error) {
    await supabase
      .from("provider_accounts")
      .update({ sync_status: "error" })
      .eq("id", id)
      .eq("owner_id", user.id);
    if (error instanceof ProviderSyncError) {
      return Response.json(
        { message: error.message },
        { status: error.status === 429 ? 429 : 502 },
      );
    }
    const message =
      error instanceof Error && error.message === "Could not load existing domains."
        ? error.message
        : "Provider sync failed. Check credentials and provider API access.";
    return Response.json({ message }, { status: 502 });
  }
}
