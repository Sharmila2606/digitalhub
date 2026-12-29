import type { SupabaseClient } from "@supabase/supabase-js";
import {
  formatBillingAmount,
  normalizeBillingCycle,
  type BillingCycle,
} from "@/lib/billing";

type RenewalTable =
  | "domains"
  | "hosting_services"
  | "email_accounts"
  | "subscriptions";
type RenewalRow = {
  id: string;
  owner_id: string;
  name: string;
  provider?: string | null;
  registrar?: string | null;
  expiry_date?: string | null;
  renewal_date?: string | null;
  last_alert_sent_at?: string | null;
  address?: string;
  plan_name?: string | null;
  plan?: string | null;
  billing_cycle?: string | null;
  annual_cost?: number | string | null;
  cost?: number | string | null;
  amount?: number | string | null;
  currency?: string | null;
};
type RenewalSetting = {
  owner_id: string;
  warning_threshold: number;
  email_alerts_enabled: boolean;
};
type RenewalItem = {
  id: string;
  table: RenewalTable;
  category: string;
  name: string;
  provider: string;
  planName: string;
  billingCycle: BillingCycle;
  cost: number | string;
  currency: string;
  renewalDate: string;
  daysRemaining: number;
  manageUrl: string;
};

export type RenewalMailResult = {
  configured: boolean;
  emailsSent: number;
  recordsAlerted: number;
  failedUsers: number;
  skippedUsers: number;
  errors: string[];
};

const emptyResult = (configured: boolean): RenewalMailResult => ({
  configured,
  emailsSent: 0,
  recordsAlerted: 0,
  failedUsers: 0,
  skippedUsers: 0,
  errors: [],
});

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  try {
    return JSON.stringify(error) ?? `Thrown value of type ${typeof error}`;
  } catch {
    return `Unserializable thrown value of type ${typeof error}`;
  }
}

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function daysUntil(date: string, today: string) {
  return Math.ceil(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) /
      86_400_000,
  );
}

function wasAlertedRecently(value: string | null | undefined, cutoff: number) {
  if (!value) return false;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && timestamp > cutoff;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function digestHtml(items: RenewalItem[]) {
  const rows = items
    .map(
      (item) => `<tr>
        <td style="padding:12px 8px;border-bottom:1px solid #e2e8f0">
          <strong>${escapeHtml(item.name)}</strong><br>
          <span style="color:#64748b">${escapeHtml(item.provider)}</span>
          <span style="display:inline-block;margin-left:6px;padding:2px 7px;border-radius:999px;background:#eff6ff;color:#1d4ed8;font-size:11px">${escapeHtml(item.planName)}</span>
          <br><span style="color:#94a3b8;font-size:11px">${escapeHtml(item.category)}</span>
        </td>
        <td style="padding:12px 8px;border-bottom:1px solid #e2e8f0">${item.billingCycle}</td>
        <td style="padding:12px 8px;border-bottom:1px solid #e2e8f0">${escapeHtml(formatBillingAmount(item.cost, item.currency))}</td>
        <td style="padding:12px 8px;border-bottom:1px solid #e2e8f0"><span style="padding:3px 8px;border-radius:999px;background:#fff7ed;color:#c2410c">${item.daysRemaining} days</span></td>
        <td style="padding:12px 8px;border-bottom:1px solid #e2e8f0;white-space:nowrap">${escapeHtml(item.renewalDate)}</td>
        <td style="padding:12px 8px;border-bottom:1px solid #e2e8f0;white-space:nowrap"><a href="${escapeHtml(item.manageUrl)}" style="display:inline-block;padding:8px 11px;border-radius:6px;background:#1d4ed8;color:#fff;text-decoration:none;font-weight:600">Manage / Renew &rarr;</a></td>
      </tr>`,
    )
    .join("");
  return `<div style="font-family:Arial,sans-serif;color:#0f172a;max-width:680px;margin:0 auto">
    <h1 style="font-size:20px;margin:0 0 8px">Upcoming renewals</h1>
    <p style="font-size:14px;color:#475569;margin:0 0 20px">These services are approaching their renewal dates.</p>
    <table style="width:100%;border-collapse:collapse;font-size:13px;text-align:left">
      <thead><tr style="background:#f8fafc;text-align:left">
        <th style="padding:10px 8px">Service &amp; Plan</th><th style="padding:10px 8px">Billing cycle</th><th style="padding:10px 8px">Cost</th>
        <th style="padding:10px 8px">Days left</th><th style="padding:10px 8px">Renewal date</th><th style="padding:10px 8px"></th>
      </tr></thead><tbody>${rows}</tbody>
    </table>
    <p style="font-size:12px;color:#64748b;margin-top:20px">Manage renewal records in your DigitalHub workspace.</p>
  </div>`;
}

function manageUrl(provider: string) {
  const name = provider.toLowerCase();
  if (name.includes("chatgpt")) return "https://chatgpt.com/#settings/Plan";
  if (name.includes("openai")) return "https://platform.openai.com/settings/organization/billing/overview";
  if (name.includes("claude")) return "https://claude.ai/settings/billing";
  if (name.includes("anthropic")) return "https://console.anthropic.com/settings/billing";
  if (name.includes("openrouter")) return "https://openrouter.ai/settings/credits";
  if (name.includes("godaddy")) return "https://account.godaddy.com/products";
  if (name.includes("cloudflare")) return "https://dash.cloudflare.com/?to=/:account/billing";
  if (name.includes("hostinger")) return "https://hpanel.hostinger.com/billing";
  if (name.includes("zoho")) return "https://store.zoho.com";
  if (name.includes("figma")) return "https://www.figma.com/billing";
  if (name.includes("vercel")) return "https://vercel.com/account/billing";
  if (name === "aws" || name.includes("amazon web services")) return "https://console.aws.amazon.com/billing/home";
  return `${(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "")}/dashboard`;
}

export async function sendRenewalAlerts(
  supabase: SupabaseClient,
): Promise<RenewalMailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ALERT_FROM_EMAIL;
  if (!apiKey || !from) return emptyResult(false);

  const settingsResult = await supabase
    .from("workspace_settings")
    .select("owner_id, warning_threshold, email_alerts_enabled")
    .eq("email_alerts_enabled", true);
  if (settingsResult.error) throw settingsResult.error;
  const settings = (settingsResult.data ?? []) as RenewalSetting[];
  if (settings.length === 0) return emptyResult(true);

  const today = new Date();
  const todayIso = isoDate(today);
  const maxDate = new Date(today);
  maxDate.setUTCDate(maxDate.getUTCDate() + 365);
  const [domainsResult, hostingResult, emailsResult, subscriptionsResult] = await Promise.all([
    supabase
      .from("domains")
      .select("id, owner_id, name, registrar, expiry_date, last_alert_sent_at, plan_name, billing_cycle, annual_cost, currency")
      .gte("expiry_date", todayIso)
      .lte("expiry_date", isoDate(maxDate)),
    supabase
      .from("hosting_services")
      .select("id, owner_id, name, provider, renewal_date, last_alert_sent_at, status, plan_name, billing_cycle, cost, currency")
      .eq("status", "Active")
      .gte("renewal_date", todayIso)
      .lte("renewal_date", isoDate(maxDate)),
    supabase
      .from("email_accounts")
      .select("id, owner_id, address, provider, renewal_date, last_alert_sent_at, status, plan_name, billing_cycle, cost, currency")
      .eq("status", "Active")
      .gte("renewal_date", todayIso)
      .lte("renewal_date", isoDate(maxDate)),
    supabase
      .from("subscriptions")
      .select("id, owner_id, name, provider, renewal_date, last_alert_sent_at, status, plan, plan_name, billing_cycle, amount, currency")
      .eq("status", "Active")
      .gte("renewal_date", todayIso)
      .lte("renewal_date", isoDate(maxDate)),
  ]);
  for (const result of [domainsResult, hostingResult, emailsResult, subscriptionsResult]) {
    if (result.error) throw result.error;
  }

  const rows = [
    ...((domainsResult.data ?? []) as RenewalRow[]).map((row) => ({
      row,
      table: "domains" as const,
      renewalDate: row.expiry_date,
      provider: row.registrar,
      cost: row.annual_cost,
    })),
    ...((hostingResult.data ?? []) as RenewalRow[]).map((row) => ({
      row,
      table: "hosting_services" as const,
      renewalDate: row.renewal_date,
      provider: row.provider,
      cost: row.cost,
    })),
    ...((emailsResult.data ?? []) as Omit<RenewalRow, "name">[]).map((row) => ({
      row: { ...row, name: row.address ?? "Email Account" },
      table: "email_accounts" as const,
      renewalDate: row.renewal_date,
      provider: row.provider,
      cost: row.cost,
    })),
    ...((subscriptionsResult.data ?? []) as RenewalRow[]).map((row) => ({
      row,
      table: "subscriptions" as const,
      renewalDate: row.renewal_date,
      provider: row.provider,
      cost: row.amount,
    })),
  ];
  const settingsByOwner = new Map(
    settings.map((setting) => [setting.owner_id, setting]),
  );
  const recentAlertCutoff = Date.now() - 7 * 86_400_000;
  const candidatesByOwner = new Map<string, RenewalItem[]>();

  for (const { row, table, renewalDate, provider, cost } of rows) {
    const setting = settingsByOwner.get(row.owner_id);
    if (!setting || !renewalDate || wasAlertedRecently(row.last_alert_sent_at, recentAlertCutoff))
      continue;
    const remaining = daysUntil(renewalDate, todayIso);
    if (remaining < 0 || remaining > (Number(setting.warning_threshold) || 30))
      continue;
    const item: RenewalItem = {
      id: row.id,
      table,
      category:
        table === "domains"
          ? "Domain"
          : table === "hosting_services"
            ? "Hosting"
            : table === "email_accounts"
              ? "Email"
              : "Subscription",
      name: row.name,
      provider: String(provider ?? ""),
      planName: String(row.plan_name ?? row.plan ?? "Plan"),
      billingCycle: normalizeBillingCycle(row.billing_cycle),
      cost: cost ?? 0,
      currency: String(row.currency ?? "USD"),
      renewalDate,
      daysRemaining: remaining,
      manageUrl: manageUrl(String(provider ?? "")),
    };
    const ownerItems = candidatesByOwner.get(row.owner_id) ?? [];
    ownerItems.push(item);
    candidatesByOwner.set(row.owner_id, ownerItems);
  }

  const result = emptyResult(true);
  for (const [ownerId, items] of candidatesByOwner) {
    const { data: userResult, error: userError } = await supabase.auth.admin.getUserById(ownerId);
    const email = userResult.user?.email;
    if (userError || !email) {
      result.skippedUsers += 1;
      const message = userError?.message ?? "User has no email address.";
      console.error(`Renewal alert skipped for user ${ownerId}: ${message}`);
      result.errors.push(message);
      continue;
    }

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [email],
          subject: `${items.length} upcoming renewal${items.length === 1 ? "" : "s"}`,
          html: digestHtml(items),
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) {
        const detail = await response.text();
        throw new Error(detail || `Resend returned ${response.status}.`);
      }
      result.emailsSent += 1;
    } catch (error: unknown) {
      result.failedUsers += 1;
      const message = errorMessage(error);
      console.error(`Renewal alert failed for user ${ownerId}: ${message}`);
      result.errors.push(message);
      continue;
    }

    const sentAt = new Date().toISOString();
    const itemsByTable = new Map<RenewalTable, string[]>();
    for (const item of items) {
      const ids = itemsByTable.get(item.table) ?? [];
      ids.push(item.id);
      itemsByTable.set(item.table, ids);
    }
    for (const [table, ids] of itemsByTable) {
      const { error } = await supabase
        .from(table)
        .update({ last_alert_sent_at: sentAt })
        .eq("owner_id", ownerId)
        .in("id", ids);
      if (error) {
        result.failedUsers += 1;
        console.error(`Renewal alert tracking update failed for user ${ownerId}: ${error.message}`);
        result.errors.push(error.message);
      } else {
        result.recordsAlerted += ids.length;
      }
    }
  }

  return result;
}