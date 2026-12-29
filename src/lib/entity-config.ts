import type { EntityKind, WorkspaceData } from "@/types";
import { apiConfigurationStatuses } from "@/lib/resource-db";
import { billingCycles } from "@/lib/billing";

export type Field = { key: string; label: string; type?: "text" | "email" | "date" | "number" | "select" | "textarea" | "switch" | "password"; required?: boolean; options?: string[]; dynamic?: "accounts" | "domains"; placeholder?: string };

export const kindLabels: Record<EntityKind, string> = {
  account: "Provider account", domain: "Domain", hosting: "Hosting service", email: "Email account", subscription: "Subscription", api: "API configuration",
};

export const pageMeta: Record<EntityKind, { title: string; description: string; singular: string; icon: string }> = {
  account: { title: "Provider Accounts", description: "Organize accounts across the services you use.", singular: "Account", icon: "accounts" },
  domain: { title: "Domains", description: "Manage registrations and track domain renewals.", singular: "Domain", icon: "domains" },
  hosting: { title: "Hosting Services", description: "Track hosting plans, linked domains and renewals.", singular: "Hosting", icon: "hosting" },
  email: { title: "Email Accounts", description: "Organize business email accounts across providers.", singular: "Email account", icon: "emails" },
  subscription: { title: "Subscriptions", description: "Track paid software, AI tools and recurring costs.", singular: "Subscription", icon: "subscriptions" },
  api: { title: "API Management", description: "Organize API configurations and monitor usage.", singular: "Configuration", icon: "api" },
};

export function getFields(kind: EntityKind, data: WorkspaceData): Field[] {
  const accountOptions = data.account.map((account) => `${account.name} · ${account.email}`);
  const domainOptions = data.domain.map((domain) => String(domain.name));
  const commonStatus = ["Active", "Inactive", "Paused"];
  const fields: Record<EntityKind, Field[]> = {
    account: [
      { key: "provider", label: "Provider", type: "select", required: true, options: ["Cloudflare", "GoDaddy", "Hostinger", "Zoho Mail", "Google Workspace", "Microsoft 365", "OpenAI", "Anthropic", "Google", "GitHub", "OpenRouter", "DigitalOcean", "AWS"] },
      { key: "name", label: "Account name", required: true, placeholder: "e.g. Studio hosting" },
      { key: "email", label: "Login email", type: "email", required: true, placeholder: "name@company.com" },
      { key: "connection", label: "Connection type", type: "select", required: true, options: ["Manual", "API"] },
      { key: "apiToken", label: "API token", type: "password", placeholder: "Cloudflare API token" },
      { key: "apiKey", label: "API key", type: "password", placeholder: "Provider API key" },
      { key: "apiSecret", label: "API secret", type: "password", placeholder: "Provider API secret" },
      { key: "category", label: "Account category", type: "select", options: ["Domains", "Hosting", "Email", "AI & APIs", "Software", "Other"] },
      { key: "notes", label: "Notes", type: "textarea" },
    ],
    domain: [
      { key: "name", label: "Domain name", required: true, placeholder: "example.com" },
      { key: "registrar", label: "Registrar", type: "select", required: true, options: ["GoDaddy", "Namecheap", "Hostinger", "Cloudflare"] },
      { key: "accountId", label: "Provider account", type: "select", dynamic: "accounts", required: true },
      { key: "planName", label: "Plan name", placeholder: "e.g. Plus, Pro, Business" },
      { key: "billingCycle", label: "Billing cycle", type: "select", options: [...billingCycles] },
      { key: "registeredOn", label: "Registration date", type: "date", required: true },
      { key: "renewalDate", label: "Expiry date", type: "date" },
      { key: "autoRenew", label: "Auto renew", type: "switch" },
      { key: "cost", label: "Renewal cost", type: "number", required: true, placeholder: "19.99" },
      { key: "currency", label: "Currency", type: "select", options: ["USD", "INR"] },
      { key: "notes", label: "Notes", type: "textarea" },
    ],
    hosting: [
      { key: "name", label: "Hosting name", required: true, placeholder: "Business Web Hosting" },
      { key: "provider", label: "Provider", type: "select", required: true, options: ["GoDaddy", "Hostinger", "DigitalOcean", "AWS"] },
      { key: "accountId", label: "Provider account", type: "select", dynamic: "accounts" },
      { key: "type", label: "Hosting type", type: "select", required: true, options: ["Shared Hosting", "VPS", "Cloud Hosting", "Dedicated Hosting"] },
      { key: "domainId", label: "Linked domain", type: "select", dynamic: "domains" },
      { key: "planName", label: "Plan name", placeholder: "e.g. Plus, Pro, Business" },
      { key: "billingCycle", label: "Billing cycle", type: "select", options: [...billingCycles] },
      { key: "cost", label: "Cost per billing cycle", type: "number", required: true },
      { key: "currency", label: "Currency", type: "select", options: ["USD", "INR"] },
      { key: "renewalDate", label: "Renewal date", type: "date", required: true },
      { key: "status", label: "Status", type: "select", options: commonStatus },
      { key: "notes", label: "Notes", type: "textarea" },
    ],
    email: [
      { key: "address", label: "Email address", type: "email", required: true, placeholder: "hello@example.com" },
      { key: "provider", label: "Email provider", type: "select", required: true, options: ["Zoho Mail", "Google Workspace", "Microsoft 365", "GoDaddy Email", "Hostinger Email"] },
      { key: "accountId", label: "Provider account", type: "select", dynamic: "accounts" },
      { key: "domainId", label: "Linked domain", type: "select", dynamic: "domains" },
      { key: "assignedUser", label: "Assigned user", required: true, placeholder: "Name or team" },
      { key: "planName", label: "Plan name", placeholder: "e.g. Plus, Pro, Business" },
      { key: "billingCycle", label: "Billing cycle", type: "select", options: [...billingCycles] },
      { key: "renewalDate", label: "Renewal date", type: "date" },
      { key: "cost", label: "Cost per billing cycle", type: "number" },
      { key: "currency", label: "Currency", type: "select", options: ["USD", "INR"] },
      { key: "status", label: "Status", type: "select", options: commonStatus },
      { key: "notes", label: "Notes", type: "textarea" },
    ],
    subscription: [
      { key: "name", label: "Service name", required: true, placeholder: "e.g. Claude" },
      { key: "provider", label: "Provider", required: true, placeholder: "e.g. Anthropic" },
      { key: "planName", label: "Plan name", required: true, placeholder: "e.g. Plus, Pro, Business" },
      { key: "accountId", label: "Linked provider account", type: "select", dynamic: "accounts" },
      { key: "billingCycle", label: "Billing cycle", type: "select", options: [...billingCycles] },
      { key: "amount", label: "Cost per billing cycle", type: "number", required: true },
      { key: "currency", label: "Currency", type: "select", options: ["USD", "INR"] },
      { key: "renewalDate", label: "Renewal date", type: "date", required: true },
      { key: "billingEmail", label: "Billing email", type: "email" },
      { key: "status", label: "Status", type: "select", options: commonStatus },
    ],
    api: [
      { key: "provider", label: "API provider", type: "select", required: true, options: ["OpenAI", "Anthropic", "Gemini", "OpenRouter"] },
      { key: "project", label: "Project", required: true },
      { key: "apiKey", label: "API Key (Optional — for live usage sync)", type: "password", placeholder: "Encrypted provider API key" },
      { key: "cost", label: "Monthly spend", type: "number", required: true },
      { key: "budget", label: "Monthly budget", type: "number", required: true },
      { key: "status", label: "Status", type: "select", options: Object.values(apiConfigurationStatuses) },
    ],
  };
  return fields[kind].map((field) => field.dynamic === "accounts" ? { ...field, options: accountOptions.length ? accountOptions : ["No accounts available"] } : field.dynamic === "domains" ? { ...field, options: domainOptions.length ? domainOptions : ["No domains available"] } : field);
}

export function valueLabel(field: Field, value: string | boolean | undefined, data: WorkspaceData) {
  if (field.key === "accountId") return data.account.find((account) => account.id === value)?.name ?? "—";
  if (field.key === "domainId") return data.domain.find((domain) => domain.id === value)?.name ?? "—";
  if (typeof value === "boolean") return value ? "On" : "Off";
  return value || "—";
}