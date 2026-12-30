"use client";

import { CalendarDays, Sparkles } from "lucide-react";
import { ProviderCombobox } from "@/components/ui/provider-combobox";
import {
  Badge,
  Button,
  Calendar,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import type { Field } from "@/lib/entity-config";
import type { DomainHealth } from "@/features/resources/hooks/useResourceManager";
import type { EntityKind } from "@/types";

type Option = { value: string; label: string };

export function ResourceFormField({
  kind,
  field,
  value,
  error,
  options,
  dateFormat,
  calendarOpen,
  hasSavedMatchingCredentials,
  checkingDomain,
  domainHealth,
  inspectionError,
  onChange,
  onCalendarOpen,
  onInspect,
}: {
  kind: EntityKind;
  field: Field;
  value: string | boolean;
  error?: string;
  options: string[] | Option[];
  dateFormat: string;
  calendarOpen: boolean;
  hasSavedMatchingCredentials: boolean;
  checkingDomain: boolean;
  domainHealth: DomainHealth | null;
  inspectionError: string;
  onChange: (value: string | boolean) => void;
  onCalendarOpen: (open: boolean) => void;
  onInspect: () => void;
}) {
  if (field.type === "switch") return (
    <div className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2">
      <div><Label htmlFor={`field-${field.key}`}>{field.label}</Label><p className="mt-1 text-xs text-slate-500">Keep this service set to renew automatically.</p></div>
      <Switch id={`field-${field.key}`} checked={Boolean(value)} onCheckedChange={onChange} />
    </div>
  );
  const providerField = ["provider", "apiProvider", "registrar"].includes(field.key);
  return (
    <>
      <Label htmlFor={`field-${field.key}`} className="mb-1.5 block">
        {field.label}{field.required && <span className="ml-0.5 text-red-500">*</span>}
      </Label>
      {providerField ? (
        <ProviderCombobox value={String(value)} options={options as string[]} placeholder={field.placeholder ?? "Type or search provider..."} onChange={onChange} />
      ) : field.type === "select" ? (
        <Select value={String(value)} onValueChange={onChange}>
          <SelectTrigger id={`field-${field.key}`}><SelectValue placeholder={`Select ${field.label.toLowerCase()}`} /></SelectTrigger>
          <SelectContent>{(options as Option[]).map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
        </Select>
      ) : field.type === "textarea" ? (
        <textarea id={`field-${field.key}`} value={String(value)} onChange={(event) => onChange(event.target.value)} rows={3} className="flex w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-50" placeholder={field.placeholder} />
      ) : field.type === "date" ? (
        <Popover open={calendarOpen} onOpenChange={onCalendarOpen}>
          <PopoverTrigger asChild><Button id={`field-${field.key}`} type="button" variant="outline" className="w-full justify-between font-normal">{value ? formatDate(String(value), dateFormat) : `Select ${field.label.toLowerCase()}`}<CalendarDays className="size-4 text-slate-400" /></Button></PopoverTrigger>
          <PopoverContent className="w-auto p-2"><Calendar selected={value ? new Date(`${value}T00:00:00`) : undefined} onSelect={(date) => {
            if (!date) return;
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const day = String(date.getDate()).padStart(2, "0");
            onChange(`${date.getFullYear()}-${month}-${day}`);
            onCalendarOpen(false);
          }} /></PopoverContent>
        </Popover>
      ) : (
        <div className="flex items-center gap-2">
          <Input id={`field-${field.key}`} type={field.type === "number" ? "number" : field.type ?? "text"} min={field.type === "number" ? "0" : undefined} step={field.type === "number" ? "0.01" : undefined} value={String(value)} onChange={(event) => onChange(event.target.value)} placeholder={["apiToken", "apiKey", "apiSecret"].includes(field.key) && hasSavedMatchingCredentials ? "Saved securely; leave blank to keep current" : field.placeholder} autoComplete={field.type === "password" ? "new-password" : undefined} />
          {kind === "domain" && field.key === "name" && <Button type="button" variant="outline" size="sm" className="h-9 shrink-0 px-3" disabled={checkingDomain} onClick={onInspect}><Sparkles className="size-3.5" />{checkingDomain ? "Checking..." : "Auto-fill & Check"}</Button>}
        </div>
      )}
      {kind === "domain" && field.key === "name" && <div className="mt-1.5 flex flex-wrap items-center gap-2">{domainHealth && <Badge tone={domainHealth.dnsResolved && domainHealth.sslValid ? "success" : "warning"}>{domainHealth.dnsResolved && domainHealth.sslValid ? "DNS Active · SSL Valid" : "Unreachable / No SSL"}</Badge>}{inspectionError && <span className="text-xs text-red-600">{inspectionError}</span>}</div>}
      {kind === "api" && field.key === "apiKey" && <p className="mt-1 text-[11px] text-slate-500">Optional: encrypted at rest; OpenAI &amp; Anthropic require an Admin key for live usage sync.</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </>
  );
}
