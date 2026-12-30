"use client";

import { useState } from "react";
import { useWorkspace } from "@/components/workspace-provider";
import { getFields } from "@/lib/entity-config";
import { useToday } from "@/lib/use-today";
import type { Entity, EntityKind } from "@/types";
import type { Field } from "@/lib/entity-config";
import type { DomainHealth } from "@/features/resources/hooks/useResourceManager";

function initialValues(kind: EntityKind, data: ReturnType<typeof useWorkspace>["data"], edit: Entity | undefined, today: string, currency: string) {
  return Object.fromEntries(getFields(kind, data).map((field) => {
    const defaultValue = field.key === "currency" ? currency
      : field.key === "cost" && kind === "email" ? "0"
        : field.key === "billingCycle" ? kind === "domain" ? "Yearly" : "Monthly"
          : field.key === "status" ? kind === "api" ? "Healthy" : "Active"
            : field.key === "autoRenew" ? edit && typeof edit.autoRenew === "boolean" ? edit.autoRenew : edit ? "" : true
              : field.key === "connection" ? "Manual"
                : field.key === "renewalDate" ? edit && typeof edit.renewalDate === "string" ? edit.renewalDate : edit ? "" : kind === "email" ? "" : today
                  : field.key === "registeredOn" || field.key === "activity" ? today
                    : field.key === "usage" ? "Manual tracking"
                      : field.key === "identifier" ? "Manual configuration" : "";
    return [field.key, edit?.[field.key] ?? (field.key === "apiProvider" ? edit?.provider : undefined) ?? defaultValue];
  })) as Record<string, string | boolean>;
}

export function useResourceForm({
  kind,
  entity,
  onSave,
}: {
  kind: EntityKind;
  entity?: Entity;
  onSave: (values: Record<string, string | boolean>) => Promise<void>;
}) {
  const { data, settings } = useWorkspace();
  const today = useToday();
  const fields = getFields(kind, data);
  const [values, setValues] = useState(() => initialValues(kind, data, entity, today, settings.currency));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [calendarOpen, setCalendarOpen] = useState<string | null>(null);
  const [domainHealth, setDomainHealth] = useState<DomainHealth | null>(null);
  const [checkingDomain, setCheckingDomain] = useState(false);
  const [inspectionError, setInspectionError] = useState("");
  const [saving, setSaving] = useState(false);
  const providerName = String(values.provider ?? "").toLowerCase();
  const apiConnection = kind === "account" && values.connection === "API";
  const supportsApiSync = ["openrouter", "openai", "chatgpt", "anthropic", "claude"].includes(providerName);
  const visibleFields = fields.filter((field) => {
    if (kind === "api" && field.key === "apiKey") return true;
    if (field.key === "apiToken") return apiConnection && providerName === "cloudflare";
    if (field.key === "apiKey" || field.key === "apiSecret") return apiConnection && ["godaddy", "namecheap"].includes(providerName);
    return true;
  });
  const hasSavedMatchingCredentials = Boolean(entity?.hasCredentials && (
    kind === "api"
      ? String(entity.provider).toLowerCase() === providerName
      : entity.connection === "API" && String(entity.provider).toLowerCase() === providerName
  ));
  const savedProviderOptions = kind === "domain"
    ? data.domain.map((record) => String(record.registrar ?? ""))
    : data[kind].map((record) => String(record.provider ?? ""));
  const providerOptionsFor = (field: Field) => Array.from(new Set([
    ...(field.options ?? []),
    ...savedProviderOptions.map((option) => option.trim()).filter(Boolean),
  ]));
  const dynamicOptions = (field: Field) => field.dynamic === "accounts"
    ? data.account.map((account) => ({ value: account.id, label: `${account.name} · ${account.email}` }))
    : field.dynamic === "domains"
      ? data.domain.map((domain) => ({ value: domain.id, label: String(domain.name) }))
      : (field.options ?? []).map((option) => ({ value: option, label: option }));

  const setFieldValue = (key: string, value: string | boolean) => setValues((current) => ({ ...current, [key]: value }));
  const inspectDomain = async () => {
    const domain = String(values.name ?? "").trim();
    if (!domain) { setInspectionError("Enter a domain name first."); return; }
    setCheckingDomain(true);
    setInspectionError("");
    try {
      const response = await fetch(`/api/domains/inspect?domain=${encodeURIComponent(domain)}`, { cache: "no-store" });
      const result = await response.json() as DomainHealth & { message?: string; registrar: string | null; registeredOn: string | null; expiryDate: string | null };
      if (!response.ok) throw new Error(result.message ?? "Domain check failed.");
      setValues((current) => ({ ...current, ...(result.registrar ? { registrar: result.registrar } : {}), ...(result.registeredOn ? { registeredOn: result.registeredOn } : {}), ...(result.expiryDate ? { renewalDate: result.expiryDate } : {}) }));
      setDomainHealth(result);
    } catch (reason) {
      setInspectionError(reason instanceof Error ? reason.message : "Domain check failed.");
    } finally { setCheckingDomain(false); }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    for (const field of visibleFields) {
      const value = values[field.key];
      if (field.required && !String(value ?? "").trim()) nextErrors[field.key] = `${field.label} is required.`;
      if (["provider", "apiProvider", "registrar"].includes(field.key) && String(value ?? "").trim().length > 60) nextErrors[field.key] = "Name must be 60 characters or fewer.";
      if (field.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) nextErrors[field.key] = "Enter a valid email address.";
      if (kind === "domain" && field.key === "name" && value && !/^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(String(value))) nextErrors[field.key] = "Enter a valid domain, such as example.com.";
      if (field.type === "number" && value !== "" && Number(value) < 0) nextErrors[field.key] = "Enter a value of 0 or greater.";
    }
    if (apiConnection && !hasSavedMatchingCredentials) {
      if (providerName === "cloudflare" && !String(values.apiToken ?? "").trim()) nextErrors.apiToken = "API token is required for Cloudflare.";
      if (["godaddy", "namecheap"].includes(providerName)) {
        if (!String(values.apiKey ?? "").trim()) nextErrors.apiKey = "API key is required.";
        if (!String(values.apiSecret ?? "").trim()) nextErrors.apiSecret = "API secret is required.";
      }
    }
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return; }
    const normalized = { ...values };
    for (const field of fields) if (["provider", "apiProvider", "registrar"].includes(field.key)) normalized[field.key] = String(values[field.key] ?? "").trim();
    if (kind === "api" && normalized.apiProvider !== undefined) { normalized.provider = normalized.apiProvider; delete normalized.apiProvider; }
    if (kind === "api") {
      const apiKey = String(values.apiKey ?? "").trim();
      normalized.identifier = entity?.identifier ?? (apiKey ? `••••${apiKey.slice(-4)}` : "Manual configuration");
      normalized.usage = entity?.usage ?? (apiKey && supportsApiSync ? "Live API Sync" : "Manual tracking");
      normalized.activity = new Date().toISOString().slice(0, 10);
    }
    setSaving(true);
    try { await onSave(normalized); } finally { setSaving(false); }
  };

  return { data, settings, fields, visibleFields, values, setFieldValue, errors, calendarOpen, setCalendarOpen, domainHealth, checkingDomain, inspectionError, inspectDomain, saving, providerOptionsFor, dynamicOptions, hasSavedMatchingCredentials, submit };
}
