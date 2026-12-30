import { monthlyBurn } from "@/lib/billing";
import { daysUntil, formatMoney } from "@/lib/utils";
import type { Entity, EntityKind, WorkspaceData } from "@/types";

export type ResourceSummaryItem = {
  label: string;
  value: string | number;
  detail: string;
  tone: "blue" | "green" | "amber" | "red";
};

function domainStatus(record: Entity, today: string, threshold: number) {
  if (!record.renewalDate) return "Unknown";
  const days = daysUntil(String(record.renewalDate), today);
  return !Number.isFinite(days) ? "Unknown" : days < 0 ? "Expired" : days <= threshold ? "Upcoming" : "Active";
}

function monthlyCost(record: Entity) {
  return monthlyBurn(Number(record.amount ?? record.cost) || 0, record.billingCycle);
}

export function getResourceSummary(
  kind: EntityKind,
  records: Entity[],
  data: WorkspaceData,
  today: string,
  threshold: number,
  currency: string,
): ResourceSummaryItem[] {
  const active = kind === "domain"
    ? records.filter((record) => domainStatus(record, today, threshold) === "Active").length
    : records.filter((record) => String(record.status ?? "Active") === "Active").length;
  const upcoming = records.filter((record) => {
    const days = daysUntil(String(record.renewalDate), today);
    return days <= threshold && days >= 0;
  }).length;
  if (kind === "domain") return [
    { label: "Total domains", value: records.length, detail: "Across all registrars", tone: "blue" },
    { label: "Active domains", value: active, detail: `More than ${threshold} days left`, tone: "green" },
    { label: "Expiring soon", value: records.filter((record) => domainStatus(record, today, threshold) === "Upcoming").length, detail: "Renewal within 30 days", tone: "amber" },
    { label: "Expired", value: records.filter((record) => domainStatus(record, today, threshold) === "Expired").length, detail: "Needs attention", tone: "red" },
  ];
  if (kind === "hosting") return [
    { label: "Total hosting", value: records.length, detail: "Plans tracked", tone: "blue" },
    { label: "Active plans", value: active, detail: "Currently in use", tone: "green" },
    { label: "Upcoming renewals", value: upcoming, detail: "Next 30 days", tone: "amber" },
    { label: "Monthly cost", value: formatMoney(records.filter((item) => item.status !== "Inactive" && String(item.currency ?? "USD") === currency).reduce((sum, item) => sum + monthlyCost(item), 0), currency), detail: `${currency} total`, tone: "blue" },
  ];
  if (kind === "email") return [
    { label: "Email accounts", value: records.length, detail: "Total mailboxes", tone: "blue" },
    { label: "Active accounts", value: records.filter((item) => item.status === "Active").length, detail: "Currently active", tone: "green" },
    { label: "Email providers", value: new Set(records.map((item) => item.provider)).size, detail: "Providers in use", tone: "amber" },
    { label: "Linked domains", value: new Set(records.map((item) => item.domainId).filter(Boolean)).size, detail: "Domains with email", tone: "blue" },
  ];
  if (kind === "subscription") return [
    { label: "Active subscriptions", value: records.filter((item) => item.status === "Active").length, detail: "Current plans", tone: "blue" },
    { label: "Monthly equivalent", value: formatMoney(records.filter((item) => item.status === "Active" && String(item.currency ?? "USD") === currency).reduce((sum, item) => sum + monthlyCost(item), 0), currency), detail: "Estimated recurring spend", tone: "green" },
    { label: "Upcoming renewals", value: upcoming, detail: "Next 30 days", tone: "amber" },
    { label: "Inactive plans", value: records.filter((item) => item.status !== "Active").length, detail: "Paused or inactive", tone: "red" },
  ];
  if (kind === "api") return [
    { label: "API providers", value: new Set(records.map((item) => item.provider)).size, detail: "Providers configured", tone: "blue" },
    { label: "Configurations", value: records.length, detail: "Active API keys", tone: "green" },
    { label: "Monthly API spend", value: formatMoney(records.reduce((sum, item) => sum + Number(item.cost ?? 0), 0), currency), detail: "Current month spend", tone: "amber" },
    { label: "Budget alerts", value: records.filter((item) => item.status === "Budget alert").length, detail: "Review these projects", tone: "red" },
  ];
  return [
    { label: "Provider accounts", value: records.length, detail: "Connected & manual", tone: "blue" },
    { label: "Providers", value: new Set(records.map((item) => item.provider)).size, detail: "Unique services", tone: "green" },
    { label: "Linked resources", value: [...data.domain, ...data.hosting, ...data.email, ...data.subscription].filter((item) => item.accountId).length, detail: "Across your accounts", tone: "amber" },
    { label: "Connection status", value: `${records.filter((item) => item.connection === "API").length} API`, detail: "Live provider integrations", tone: "blue" },
  ];
}
