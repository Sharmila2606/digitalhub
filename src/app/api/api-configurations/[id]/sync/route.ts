import { getAuthenticatedSupabase } from "@/lib/supabase/auth-context";
import { decryptProviderCredential } from "@/lib/provider-credentials";
import { apiConfigurationStatuses, fromDatabaseRow } from "@/lib/resource-db";

type RouteContext = { params: Promise<{ id: string }> };
type JsonRecord = Record<string, unknown>;

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is JsonRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function startOfMonthUnix() {
  const now = new Date();
  return Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) / 1000);
}

function startOfMonthIso() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

function sumOpenAiCost(payload: unknown) {
  if (!isRecord(payload) || !Array.isArray(payload.data)) return 0;
  let total = 0;
  for (const bucket of payload.data) {
    if (!isRecord(bucket) || !Array.isArray(bucket.results)) continue;
    for (const result of bucket.results) {
      if (!isRecord(result)) continue;
      if (typeof result.amount === "number") total += result.amount;
      else if (typeof result.amount === "object" && isRecord(result.amount) && typeof result.amount.value === "number") {
        total += result.amount.value;
      } else if (typeof result.value === "number") {
        total += result.value;
      }
    }
  }
  return total / 100;
}

function sumAnthropicCost(payload: unknown) {
  if (!isRecord(payload) || !Array.isArray(payload.data)) return 0;
  let total = 0;
  for (const bucket of payload.data) {
    if (!isRecord(bucket)) continue;
    if (typeof bucket.cost_usd === "number") total += bucket.cost_usd;
    if (typeof bucket.amount === "number") total += bucket.amount;
    if (typeof bucket.cost === "number") total += bucket.cost;
    if (Array.isArray(bucket.results)) {
      for (const result of bucket.results) {
        if (!isRecord(result)) continue;
        if (typeof result.cost_usd === "number") total += result.cost_usd;
        else if (typeof result.amount === "number") total += result.amount;
        else if (typeof result.cost === "number") total += result.cost;
      }
    }
  }
  return total;
}

async function fetchUsage(url: string, headers: HeadersInit) {
  const response = await fetch(url, {
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    const statusMessage = response.status === 401
      ? "Provider authentication failed. Check the stored API key and permissions."
      : response.status === 403
        ? "Provider access was forbidden. Check that an Admin API key is configured."
        : response.status === 429
          ? "Provider rate limit reached. Try again later."
          : `Provider usage request failed with status ${response.status}.`;
    throw new Error(statusMessage);
  }
  return response.json() as Promise<unknown>;
}

export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!uuidPattern.test(id)) {
    return Response.json({ message: "Invalid API configuration ID." }, { status: 400 });
  }

  const { supabase, user } = await getAuthenticatedSupabase();
  if (!user) return Response.json({ message: "Authentication required." }, { status: 401 });

  const { data: configuration, error: loadError } = await supabase
    .from("api_configurations")
    .select("*")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (loadError) return Response.json({ message: "Could not load API configuration." }, { status: 500 });
  if (!configuration) return Response.json({ message: "API configuration not found." }, { status: 404 });

  if (String(configuration.sync_status).toLowerCase() === "syncing") {
    return Response.json({ message: "API usage sync is already in progress." }, { status: 409 });
  }

  try {
    const { data: lockRow, error: lockError } = await supabase
      .from("api_configurations")
      .update({ sync_status: "syncing" })
      .eq("id", id)
      .eq("owner_id", user.id)
      .neq("sync_status", "syncing")
      .select("id")
      .maybeSingle();
    if (lockError) throw new Error("Could not update sync status.");
    if (!lockRow) return Response.json({ message: "API usage sync is already in progress." }, { status: 409 });

    if (typeof configuration.api_key !== "string" || !configuration.api_key) {
      throw new Error("API credentials are missing. Add an API key to enable live sync.");
    }

    const apiKey = decryptProviderCredential(configuration.api_key);
    const provider = String(configuration.provider).toLowerCase();
    let cost = 0;
    let usage = "$0.00 used";

    if (provider === "openrouter") {
      const payload = await fetchUsage("https://openrouter.ai/api/v1/auth/key", {
        Authorization: `Bearer ${apiKey}`,
      });
      if (!isRecord(payload) || !isRecord(payload.data)) {
        throw new Error("OpenRouter returned an invalid usage response.");
      }
      const usageValue = typeof payload.data.usage === "number" ? payload.data.usage : 0;
      const limitValue = typeof payload.data.limit === "number" ? payload.data.limit : null;
      cost = usageValue;
      usage = limitValue !== null
        ? `$${cost.toFixed(2)} / $${limitValue.toFixed(2)}`
        : `$${cost.toFixed(2)} used`;
    } else if (provider === "openai" || provider === "chatgpt") {
      const query = new URLSearchParams({
        start_time: String(startOfMonthUnix()),
        bucket_width: "1d",
      });
      const payload = await fetchUsage(`https://api.openai.com/v1/organization/costs?${query}`, {
        Authorization: `Bearer ${apiKey}`,
      });
      cost = sumOpenAiCost(payload);
      usage = `$${cost.toFixed(2)} used`;
    } else if (provider === "anthropic" || provider === "claude") {
      const query = new URLSearchParams({
        starting_at: startOfMonthIso(),
        bucket_width: "1d",
      });
      const payload = await fetchUsage(`https://api.anthropic.com/v1/organizations/cost_report?${query}`, {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      });
      cost = sumAnthropicCost(payload);
      usage = `$${cost.toFixed(2)} used`;
    } else {
      throw new Error("Live usage sync is supported for OpenRouter, OpenAI, and Anthropic only.");
    }

    const budget = Number(configuration.budget) || 0;
    const status = String(configuration.status).toLowerCase() === "paused"
      ? apiConfigurationStatuses.paused
      : budget > 0 && cost >= budget * 0.8
        ? apiConfigurationStatuses.budgetAlert
        : apiConfigurationStatuses.healthy;
    const syncedAt = new Date().toISOString();
    const { data: updated, error: updateError } = await supabase
      .from("api_configurations")
      .update({
        cost,
        usage,
        status,
        activity: syncedAt.slice(0, 10),
        last_synced_at: syncedAt,
        sync_status: "synced",
        updated_at: syncedAt,
      })
      .eq("id", id)
      .eq("owner_id", user.id)
      .select("*")
      .single();
    if (updateError || !updated) throw new Error("Could not save usage sync results.");

    return Response.json(fromDatabaseRow("api", updated as JsonRecord));
  } catch (error) {
    await supabase
      .from("api_configurations")
      .update({ sync_status: "error", updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("owner_id", user.id);

    return Response.json(
      { message: error instanceof Error ? error.message : "API usage sync failed." },
      { status: 502 },
    );
  }
}
