import { createClient } from "@supabase/supabase-js";
import { decryptProviderCredential } from "@/lib/provider-credentials";
import { apiConfigurationStatuses } from "@/lib/resource-db";
import {
  sendRenewalAlerts,
  type RenewalMailResult,
} from "@/lib/alerts/renewal-mailer";

type JsonRecord = Record<string, unknown>;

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

async function providerJson(url: string, headers: HeadersInit) {
  const response = await fetch(url, {
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`Provider returned status ${response.status}.`);
  return response.json() as Promise<unknown>;
}

function openAiCost(payload: unknown) {
  if (!isRecord(payload) || !Array.isArray(payload.data)) return 0;
  let cents = 0;
  for (const bucket of payload.data) {
    if (!isRecord(bucket) || !Array.isArray(bucket.results)) continue;
    for (const result of bucket.results) {
      if (!isRecord(result)) continue;
      if (typeof result.amount === "number") cents += result.amount;
      else if (isRecord(result.amount) && typeof result.amount.value === "number") cents += result.amount.value;
      else if (typeof result.value === "number") cents += result.value;
    }
  }
  return cents / 100;
}

function anthropicCost(payload: unknown) {
  if (!isRecord(payload) || !Array.isArray(payload.data)) return 0;
  let total = 0;
  for (const bucket of payload.data) {
    if (!isRecord(bucket)) continue;
    for (const key of ["cost_usd", "amount", "cost"] as const) {
      if (typeof bucket[key] === "number") total += bucket[key];
    }
    if (Array.isArray(bucket.results)) {
      for (const result of bucket.results) {
        if (!isRecord(result)) continue;
        for (const key of ["cost_usd", "amount", "cost"] as const) {
          if (typeof result[key] === "number") total += result[key];
        }
      }
    }
  }
  return total;
}

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET;
  if (!secret || authorization !== `Bearer ${secret}`) {
    return Response.json({ message: "Unauthorized cron request." }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    return Response.json({ message: "Cron service configuration is missing." }, { status: 500 });
  }

  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const accountResult = await supabase
    .from("provider_accounts")
    .select("id, provider, connection_type, api_token, api_key, api_secret")
    .eq("connection_type", "API");

  let accountSynced = 0;
  let accountErrors = 0;
  for (const account of accountResult.data ?? []) {
    try {
      const provider = String(account.provider).toLowerCase();
      if (provider === "cloudflare" && typeof account.api_token === "string" && account.api_token) {
        await providerJson("https://api.cloudflare.com/client/v4/zones?per_page=1", {
          Authorization: `Bearer ${decryptProviderCredential(account.api_token)}`,
        });
        accountSynced += 1;
      } else if (provider === "godaddy" && typeof account.api_key === "string" && account.api_key && typeof account.api_secret === "string" && account.api_secret) {
        await providerJson("https://api.godaddy.com/v1/domains?limit=1", {
          Authorization: `sso-key ${decryptProviderCredential(account.api_key)}:${decryptProviderCredential(account.api_secret)}`,
        });
        accountSynced += 1;
      } else {
        continue;
      }
      await supabase
        .from("provider_accounts")
        .update({ last_synced_at: new Date().toISOString(), sync_status: "synced" })
        .eq("id", account.id);
    } catch {
      accountErrors += 1;
      await supabase
        .from("provider_accounts")
        .update({ sync_status: "error" })
        .eq("id", account.id);
    }
  }

  const apiResult = await supabase
    .from("api_configurations")
    .select("*")
    .in("provider", ["OpenRouter", "OpenAI", "ChatGPT", "Anthropic", "Claude"]);

  let apiSynced = 0;
  let apiErrors = 0;
  for (const configuration of apiResult.data ?? []) {
    const id = String(configuration.id);
    try {
      await supabase.from("api_configurations").update({ sync_status: "syncing" }).eq("id", id).neq("sync_status", "syncing");
      if (typeof configuration.api_key !== "string" || !configuration.api_key) throw new Error("Missing API key.");

      const apiKey = decryptProviderCredential(configuration.api_key);
      const provider = String(configuration.provider).toLowerCase();
      let cost = 0;
      let usage = "$0.00 used";

      if (provider === "openrouter") {
        const payload = await providerJson("https://openrouter.ai/api/v1/auth/key", { Authorization: `Bearer ${apiKey}` });
        if (!isRecord(payload) || !isRecord(payload.data)) throw new Error("Invalid OpenRouter response.");
        const used = typeof payload.data.usage === "number" ? payload.data.usage : 0;
        const limit = typeof payload.data.limit === "number" ? payload.data.limit : null;
        cost = used;
        usage = limit === null ? `$${cost.toFixed(2)} used` : `$${cost.toFixed(2)} / $${limit.toFixed(2)}`;
      } else if (provider === "openai" || provider === "chatgpt") {
        const query = new URLSearchParams({ start_time: String(startOfMonthUnix()), bucket_width: "1d" });
        const payload = await providerJson(`https://api.openai.com/v1/organization/costs?${query}`, { Authorization: `Bearer ${apiKey}` });
        cost = openAiCost(payload);
        usage = `$${cost.toFixed(2)} used`;
      } else if (provider === "anthropic" || provider === "claude") {
        const query = new URLSearchParams({ starting_at: startOfMonthIso(), bucket_width: "1d" });
        const payload = await providerJson(`https://api.anthropic.com/v1/organizations/cost_report?${query}`, {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        });
        cost = anthropicCost(payload);
        usage = `$${cost.toFixed(2)} used`;
      } else {
        continue;
      }

      const budget = Number(configuration.budget) || 0;
      const status = String(configuration.status).toLowerCase() === "paused"
        ? apiConfigurationStatuses.paused
        : budget > 0 && cost >= budget * 0.8
          ? apiConfigurationStatuses.budgetAlert
          : apiConfigurationStatuses.healthy;
      const syncedAt = new Date().toISOString();
      await supabase.from("api_configurations").update({
        cost,
        usage,
        status,
        activity: syncedAt.slice(0, 10),
        last_synced_at: syncedAt,
        sync_status: "synced",
        updated_at: syncedAt,
      }).eq("id", id);
      apiSynced += 1;
    } catch {
      apiErrors += 1;
      await supabase.from("api_configurations").update({ sync_status: "error" }).eq("id", id);
    }
  }

  let renewalAlerts: RenewalMailResult;
  try {
    renewalAlerts = await sendRenewalAlerts(supabase);
  } catch (error: unknown) {
    let message: string;
    if (error instanceof Error) {
      message = error.message;
    } else {
      try {
        message = JSON.stringify(error) ?? `Thrown value of type ${typeof error}`;
      } catch {
        message = `Unserializable thrown value of type ${typeof error}`;
      }
    }
    console.error(`Renewal alert run failed: ${message}`);
    renewalAlerts = {
      configured: Boolean(
        process.env.RESEND_API_KEY && process.env.ALERT_FROM_EMAIL,
      ),
      emailsSent: 0,
      recordsAlerted: 0,
      failedUsers: 1,
      skippedUsers: 0,
      errors: [message],
    };
  }

  return Response.json({
    accountSynced,
    accountErrors,
    apiSynced,
    apiErrors,
    renewalAlerts,
  });
}
