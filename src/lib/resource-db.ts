import type { Entity, EntityKind } from "@/types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeBillingCycle } from "@/lib/billing";

export const resourceTables: Record<EntityKind, string> = {
  account: "provider_accounts",
  domain: "domains",
  hosting: "hosting_services",
  email: "email_accounts",
  subscription: "subscriptions",
  api: "api_configurations",
};

export const resourceSlugs: Record<EntityKind, string> = {
  account: "provider-accounts",
  domain: "domains",
  hosting: "hosting-services",
  email: "email-accounts",
  subscription: "subscriptions",
  api: "api-configurations",
};

export const apiConfigurationStatuses = {
  healthy: "Healthy",
  budgetAlert: "Budget alert",
  paused: "Paused",
} as const;
const supportedCurrencies = new Set(["USD", "INR"]);

const accountSyncProviders = new Set(["cloudflare", "godaddy"]);
const apiSyncProviders = new Set([
  "openrouter",
  "openai",
  "chatgpt",
  "anthropic",
  "claude",
]);

const columns: Record<EntityKind, Record<string, string>> = {
  account: {
    provider: "provider", name: "name", email: "email", category: "category", notes: "notes", connection: "connection_type",
  },
  domain: {
    name: "name", registrar: "registrar", accountId: "account_id", registeredOn: "registered_on", renewalDate: "expiry_date", autoRenew: "auto_renew", providerStatus: "provider_status", planName: "plan_name", billingCycle: "billing_cycle", cost: "annual_cost", currency: "currency", lastAlertSentAt: "last_alert_sent_at", notes: "notes",
  },
  hosting: {
    name: "name", provider: "provider", accountId: "account_id", type: "hosting_type", domainId: "domain_id", planName: "plan_name", billingCycle: "billing_cycle", cost: "cost", currency: "currency", renewalDate: "renewal_date", lastAlertSentAt: "last_alert_sent_at", status: "status", notes: "notes",
  },
  email: {
    address: "address", provider: "provider", accountId: "account_id", domainId: "domain_id", assignedUser: "assigned_user", planName: "plan_name", billingCycle: "billing_cycle", cost: "cost", currency: "currency", renewalDate: "renewal_date", lastAlertSentAt: "last_alert_sent_at", status: "status", notes: "notes",
  },
  subscription: {
    name: "name", provider: "provider", plan: "plan", planName: "plan_name", accountId: "account_id", billingCycle: "billing_cycle", amount: "amount", currency: "currency", renewalDate: "renewal_date", lastAlertSentAt: "last_alert_sent_at", billingEmail: "billing_email", status: "status",
  },
  api: {
    provider: "provider", project: "project", identifier: "identifier", usage: "usage", cost: "cost", budget: "budget", activity: "activity", status: "status",
  },
};

const requiredFields: Record<EntityKind, string[]> = {
  account: ["provider", "name", "email"],
  domain: ["name", "registrar", "accountId", "registeredOn", "cost"],
  hosting: ["name", "provider", "type", "cost"],
  email: ["address", "provider", "assignedUser"],
  subscription: ["name", "provider", "planName", "amount", "renewalDate"],
  api: ["provider", "project", "cost", "budget"],
};

export function validateResource(kind: EntityKind, values: Record<string, unknown>) {
  for (const key of requiredFields[kind]) {
    if (values[key] === undefined || values[key] === null || String(values[key]).trim() === "") {
      return `${key} is required.`;
    }
  }
  if (
    values.planName !== undefined &&
    values.planName !== null &&
    /^\d+$/.test(String(values.planName).trim())
  ) {
    return "Plan name should be a plan label like Plus or Pro, not a number.";
  }
  const providerKey = kind === "domain" ? "registrar" : "provider";
  const provider = values[providerKey];
  if (typeof provider !== "string" || !provider.trim()) {
    return `${providerKey} is required.`;
  }
  if (provider.trim().length > 60) {
    return `${providerKey} must be 60 characters or fewer.`;
  }
  if (
    ["domain", "hosting", "email", "subscription"].includes(kind) &&
    values.currency !== undefined &&
    !supportedCurrencies.has(String(values.currency))
  ) {
    return "currency must be USD or INR.";
  }
  if (
    values.billingCycle !== undefined &&
    !["weekly", "monthly", "yearly", "annual"].includes(
      String(values.billingCycle).trim().toLowerCase(),
    )
  ) {
    return "billingCycle must be Weekly, Monthly, or Yearly.";
  }
  if (
    kind === "api" &&
    values.status !== undefined &&
    !Object.values(apiConfigurationStatuses).some((status) => status === values.status)
  ) {
    return `status must be one of: ${Object.values(apiConfigurationStatuses).join(", ")}.`;
  }
  if (kind === "domain" && !/^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(String(values.name))) {
    return "Enter a valid domain name.";
  }
  if ((kind === "account" || kind === "email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(values[kind === "account" ? "email" : "address"]))) {
    return "Enter a valid email address.";
  }
  for (const key of ["cost", "amount", "budget"]) {
    if (values[key] !== undefined && (!Number.isFinite(Number(values[key])) || Number(values[key]) < 0)) {
      return `${key} must be a non-negative number.`;
    }
  }
  if (
    kind === "domain" &&
    typeof values.renewalDate === "string" &&
    values.renewalDate.trim() &&
    typeof values.registeredOn === "string" &&
    values.registeredOn.trim() &&
    values.renewalDate < values.registeredOn
  ) {
    return "Expiry date must be on or after registration date.";
  }
  return null;
}

export function normalizeApiConfigurationValues(values: Record<string, unknown>) {
  const normalized = { ...values };
  const apiKey = typeof values.apiKey === "string" ? values.apiKey.trim() : "";
  const identifier = typeof values.identifier === "string" ? values.identifier.trim() : "";
  const usage = typeof values.usage === "string" ? values.usage.trim() : "";
  const status = typeof values.status === "string" ? values.status.trim() : "";

  normalized.identifier = identifier || (apiKey ? `••••${apiKey.slice(-4)}` : "Manual configuration");
  normalized.usage = usage || (apiKey ? "Live API Sync" : "Manual tracking");
  normalized.status = status || apiConfigurationStatuses.healthy;
  return normalized;
}

export async function validateResourceReferences(
  supabase: SupabaseClient,
  ownerId: string,
  kind: EntityKind,
  values: Record<string, unknown>,
) {
  const references = [
    ...(values.accountId ? [{ field: "accountId", table: "provider_accounts", label: "provider account" }] : []),
    ...(values.domainId ? [{ field: "domainId", table: "domains", label: "domain" }] : []),
  ];

  for (const reference of references) {
    const { data, error } = await supabase
      .from(reference.table)
      .select("id")
      .eq("id", String(values[reference.field]))
      .eq("owner_id", ownerId)
      .maybeSingle();
    if (error || !data) return `Selected ${reference.label} was not found in your workspace.`;
  }

  if (kind === "domain" && !values.accountId) return "Select a provider account from your workspace.";
  return null;
}

export function toDatabaseRow(kind: EntityKind, values: Record<string, unknown>) {
  const row = Object.fromEntries(
    Object.entries(columns[kind])
      .filter(([key]) => values[key] !== undefined)
      .map(([key, column]) => {
        if (
          (key === "provider" || key === "registrar") &&
          typeof values[key] === "string"
        ) {
          return [column, values[key].trim()];
        }
        if (key === "billingCycle") {
          return [column, normalizeBillingCycle(values[key])];
        }
        if (kind === "domain" && key === "autoRenew") {
          return [column, typeof values[key] === "boolean" ? values[key] : null];
        }
        return [column, values[key] === "" ? null : values[key]];
      }),
  );
  if (kind === "subscription" && row.plan_name !== undefined && row.plan === undefined) {
    row.plan = row.plan_name;
  }
  return row;
}

export function fromDatabaseRow(kind: EntityKind, row: Record<string, unknown>): Entity {
  const provider = String(row.provider ?? "").toLowerCase();
  const hasSyncAdapter =
    kind === "account"
      ? accountSyncProviders.has(provider)
      : kind === "api" && apiSyncProviders.has(provider);
  const mapped = Object.fromEntries(
    Object.entries(columns[kind]).map(([key, column]) => {
      const value = key === "planName"
        ? row.plan_name ?? (kind === "subscription" ? row.plan : undefined)
        : row[column];
      return [
        key,
        key === "billingCycle" && value != null
          ? normalizeBillingCycle(value)
          : typeof value === "number"
          ? String(value)
          : value,
      ];
    }),
  );
  return {
    id: String(row.id),
    kind,
    ...mapped,
    ...(kind === "account"
      ? {
          hasCredentials:
            provider === "cloudflare"
              ? Boolean(row.api_token)
              : provider === "godaddy"
                ? Boolean(row.api_key && row.api_secret)
                : false,
          lastSyncedAt: row.last_synced_at ?? "",
          syncStatus: hasSyncAdapter ? row.sync_status ?? "manual" : "manual",
        }
      : kind === "api"
        ? {
            hasCredentials: Boolean(row.api_key),
            lastSyncedAt: row.last_synced_at ?? "",
            syncStatus: hasSyncAdapter ? row.sync_status ?? "manual" : "manual",
          }
        : {}),
  } as Entity;
}