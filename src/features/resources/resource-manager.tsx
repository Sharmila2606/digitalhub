"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowDownUp,
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  Download,
  ExternalLink,
  Eye,
  Globe2,
  KeyRound,
  Mail,
  LayoutGrid,
  List,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Server,
  Sparkles,
  CreditCard,
  Trash2,
  Upload,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useWorkspace } from "@/components/workspace-provider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Calendar,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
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
  Separator,
  Skeleton,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/primitives";
import { ProviderCombobox } from "@/components/ui/provider-combobox";
import {
  ConfirmRenewalModal,
  type RenewalUpdate,
} from "@/features/resources/components/confirm-renewal-modal";
import {
  CsvImportModal,
  type CsvImportResult,
} from "@/features/resources/components/csv-import-modal";
import {
  exportRecordsToCsv,
  type CsvResourceType,
  type CsvValidRow,
} from "@/lib/csv-utils";
import { formatDate, formatMoney, daysUntil } from "@/lib/utils";
import { formatBillingAmount, monthlyBurn } from "@/lib/billing";
import { accountsRequests } from "@/features/accounts/api/accounts-requests";
import { apiRequests } from "@/features/api-management/api/api-requests";
import { useToday } from "@/lib/use-today";
import {
  getFields,
  kindLabels,
  pageMeta,
  valueLabel,
  type Field,
} from "@/lib/entity-config";
import type { Entity, EntityKind } from "@/types";

type Column = {
  label: string;
  key: string;
  render?: (entity: Entity) => React.ReactNode;
  sort?: string;
};

type DomainHealth = {
  dnsResolved: boolean;
  sslValid: boolean;
  sslExpiryDate: string | null;
};

function isCsvResourceKind(kind: EntityKind): kind is CsvResourceType {
  return ["domain", "hosting", "email", "subscription"].includes(kind);
}

const nowrapColumnKeys = new Set([
  "cost",
  "amount",
  "renewalDate",
  "activity",
  "days",
  "autoRenew",
  "status",
]);

function accountName(id: string | boolean | undefined, accounts: Entity[]) {
  return accounts.find((account) => account.id === id)?.name ?? "Unlinked";
}
function domainName(id: string | boolean | undefined, domains: Entity[]) {
  return domains.find((domain) => domain.id === id)?.name ?? "—";
}
function statusTone(value: string) {
  if (["Active", "Healthy", "Manual"].includes(value))
    return "success" as const;
  if (
    ["Budget alert", "Expiring", "Upcoming", "Paused", "Warning"].includes(
      value,
    )
  )
    return "warning" as const;
  if (
    ["Expired", "Over Budget", "Alert", "Inactive", "Critical"].includes(value)
  )
    return "danger" as const;
  return "neutral" as const;
}
function domainStatus(entity: Entity, today: string, threshold = 30) {
  if (!entity.renewalDate) return "Unknown";
  const days = daysUntil(String(entity.renewalDate), today);
  if (!Number.isFinite(days)) return "Unknown";
  return days < 0 ? "Expired" : days <= threshold ? "Upcoming" : "Active";
}
function canSyncAccount(account: Entity) {
  return (
    account.connection === "API" &&
    account.hasCredentials === true &&
    ["cloudflare", "godaddy"].includes(String(account.provider).toLowerCase())
  );
}
function canSyncApi(configuration: Entity) {
  return (
    configuration.hasCredentials === true &&
    ["openrouter", "openai", "chatgpt", "anthropic", "claude"].includes(
      String(configuration.provider).toLowerCase(),
    )
  );
}
function ProviderMark({ name }: { name: string }) {
  const initials =
    name
      .replace(/[^A-Za-z0-9]/g, "")
      .slice(0, 2)
      .toUpperCase() || "DH";
  const colors: Record<string, string> = {
    GoDaddy: "bg-slate-900",
    Hostinger: "bg-violet-700",
    Namecheap: "bg-emerald-700",
    "Zoho Mail": "bg-red-700",
    OpenAI: "bg-teal-700",
    Anthropic: "bg-amber-700",
    Google: "bg-blue-700",
    GitHub: "bg-slate-800",
    Canva: "bg-cyan-700",
    Gemini: "bg-indigo-700",
  };
  return (
    <span
      className={`flex size-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold text-white ${colors[name] ?? "bg-slate-600"}`}
    >
      {initials}
    </span>
  );
}

function monthlyCost(entity: Entity) {
  const amount = Number(entity.amount ?? entity.cost) || 0;
  return monthlyBurn(amount, entity.billingCycle);
}

function planBadge(value: string | boolean | undefined) {
  return value ? <Badge tone="blue">{String(value)}</Badge> : <span>—</span>;
}

function getColumns(
  kind: EntityKind,
  data: ReturnType<typeof useWorkspace>["data"],
  today: string,
  dateFormat: string,
  threshold: number,
  defaultCurrency: string,
): Column[] {
  if (kind === "domain")
    return [
      { label: "Domain name", key: "name" },
      { label: "Registrar", key: "registrar" },
      {
        label: "Current Plan",
        key: "planName",
        render: (item) => planBadge(item.planName),
      },
      {
        label: "Billing Cycle",
        key: "billingCycle",
        render: (item) => <Badge>{String(item.billingCycle ?? "Yearly")}</Badge>,
      },
      {
        label: "Renewal cost",
        key: "cost",
        render: (item) =>
          formatBillingAmount(
            String(item.cost ?? 0),
            String(item.currency ?? defaultCurrency),
          ),
      },
      {
        label: "Provider account",
        key: "accountId",
        render: (item) => accountName(item.accountId, data.account),
      },
      {
        label: "Expiry date",
        key: "renewalDate",
        render: (item) =>
          item.renewalDate
            ? formatDate(String(item.renewalDate), dateFormat)
            : "—",
        sort: "renewalDate",
      },
      {
        label: "Days left",
        key: "days",
        render: (item) => {
          const days = daysUntil(String(item.renewalDate), today);
          if (!Number.isFinite(days)) return <span>—</span>;
          return (
            <span
              className={
                days <= threshold
                  ? "font-medium text-amber-700"
                  : "text-slate-600"
              }
            >
              {days < 0 ? `${Math.abs(days)} days ago` : `${days} days`}
            </span>
          );
        },
      },
      {
        label: "Auto renew",
        key: "autoRenew",
        render: (item) =>
          item.autoRenew === true ? (
            <Badge tone="success">On</Badge>
          ) : item.autoRenew === false ? (
            <Badge>Off</Badge>
          ) : (
            <span className="text-slate-400">Unknown</span>
          ),
      },
      {
        label: "Status",
        key: "status",
        render: (item) => (
          <Badge tone={statusTone(domainStatus(item, today, threshold))}>
            {domainStatus(item, today, threshold)}
          </Badge>
        ),
      },
    ];
  if (kind === "hosting")
    return [
      { label: "Hosting name", key: "name" },
      { label: "Provider", key: "provider" },
      {
        label: "Current Plan",
        key: "planName",
        render: (item) => planBadge(item.planName),
      },
      { label: "Type", key: "type" },
      {
        label: "Linked domain",
        key: "domainId",
        render: (item) => domainName(item.domainId, data.domain),
      },
      {
        label: "Renewal date",
        key: "renewalDate",
        render: (item) => formatDate(String(item.renewalDate), dateFormat),
      },
      {
        label: "Billing Cycle",
        key: "billingCycle",
        render: (item) => <Badge>{String(item.billingCycle ?? "Monthly")}</Badge>,
      },
      {
        label: "Renewal cost",
        key: "cost",
        render: (item) =>
          formatBillingAmount(
            String(item.cost ?? 0),
            String(item.currency ?? defaultCurrency),
          ),
      },
      {
        label: "Status",
        key: "status",
        render: (item) => (
          <Badge tone={statusTone(String(item.status))}>
            {String(item.status)}
          </Badge>
        ),
      },
    ];
  if (kind === "email")
    return [
      { label: "Email address", key: "address" },
      { label: "Provider", key: "provider" },
      {
        label: "Provider account",
        key: "accountId",
        render: (item) => accountName(item.accountId, data.account),
      },
      {
        label: "Domain",
        key: "domainId",
        render: (item) => domainName(item.domainId, data.domain),
      },
      { label: "Assigned user", key: "assignedUser" },
      {
        label: "Current Plan",
        key: "planName",
        render: (item) => planBadge(item.planName),
      },
      {
        label: "Billing Cycle",
        key: "billingCycle",
        render: (item) => <Badge>{String(item.billingCycle ?? "Monthly")}</Badge>,
      },
      {
        label: "Renewal cost",
        key: "cost",
        render: (item) =>
          formatBillingAmount(
            String(item.cost ?? 0),
            String(item.currency ?? defaultCurrency),
          ),
      },
      {
        label: "Renewal date",
        key: "renewalDate",
        render: (item) =>
          item.renewalDate
            ? formatDate(String(item.renewalDate), dateFormat)
            : "—",
      },
      {
        label: "Status",
        key: "status",
        render: (item) => (
          <Badge tone={statusTone(String(item.status))}>
            {String(item.status)}
          </Badge>
        ),
      },
    ];
  if (kind === "subscription")
    return [
      { label: "Service", key: "name" },
      { label: "Provider", key: "provider" },
      {
        label: "Current Plan",
        key: "planName",
        render: (item) => planBadge(item.planName ?? item.plan),
      },
      {
        label: "Billing Cycle",
        key: "billingCycle",
        render: (item) => <Badge>{String(item.billingCycle ?? "Monthly")}</Badge>,
      },
      {
        label: "Renewal cost",
        key: "amount",
        render: (item) =>
          formatBillingAmount(
            String(item.amount ?? 0),
            String(item.currency ?? defaultCurrency),
          ),
      },
      {
        label: "Renewal",
        key: "renewalDate",
        render: (item) => formatDate(String(item.renewalDate), dateFormat),
      },
      {
        label: "Status",
        key: "status",
        render: (item) => (
          <Badge tone={statusTone(String(item.status))}>
            {String(item.status)}
          </Badge>
        ),
      },
    ];
  if (kind === "api")
    return [
      { label: "Provider", key: "provider" },
      { label: "Project", key: "project" },
      {
        label: "Key identifier",
        key: "identifier",
        render: (item) => (
          <span className="font-mono text-xs text-slate-500">
            {String(item.identifier ?? "demo-••••-new")}
          </span>
        ),
      },
      {
        label: "Usage",
        key: "usage",
        render: (item) => <span>{String(item.usage ?? "0%")}</span>,
      },
      {
        label: "Monthly cost",
        key: "cost",
        render: (item) => formatMoney(String(item.cost ?? 0), defaultCurrency),
      },
      {
        label: "Budget",
        key: "budget",
        render: (item) =>
          formatMoney(String(item.budget ?? 0), defaultCurrency),
      },
      {
        label: "Last activity",
        key: "activity",
        render: (item) =>
          item.activity ? formatDate(String(item.activity), dateFormat) : "—",
      },
      {
        label: "Status",
        key: "status",
        render: (item) => (
          <Badge tone={statusTone(String(item.status))}>
            {String(item.status)}
          </Badge>
        ),
      },
    ];
  return [
    { label: "Account", key: "name" },
    { label: "Provider", key: "provider" },
    { label: "Login email", key: "email" },
    { label: "Category", key: "category" },
    {
      label: "Linked resources",
      key: "resources",
      render: (item) => {
        const count = [
          ...data.domain,
          ...data.hosting,
          ...data.email,
          ...data.subscription,
        ].filter((resource) => resource.accountId === item.id).length;
        return (
          <span>
            {count} {count === 1 ? "resource" : "resources"}
          </span>
        );
      },
    },
    {
      label: "Connection",
      key: "connection",
      render: (item) => (
        <Badge tone={item.connection === "API" ? "blue" : "neutral"}>
          {String(item.connection ?? "Manual")}
        </Badge>
      ),
    },
  ];
}

function initialValues(
  kind: EntityKind,
  data: ReturnType<typeof useWorkspace>["data"],
  edit?: Entity,
  today = "",
  currency = "USD",
) {
  const fields = getFields(kind, data);
  return Object.fromEntries(
    fields.map((field) => {
      const defaultValue =
        field.key === "currency"
          ? currency
          : field.key === "cost" && kind === "email"
            ? "0"
          : field.key === "billingCycle"
            ? kind === "domain"
              ? "Yearly"
              : "Monthly"
            : field.key === "status"
              ? kind === "api"
                ? "Healthy"
                : "Active"
              : field.key === "autoRenew"
                ? edit
                  ? typeof edit.autoRenew === "boolean"
                    ? edit.autoRenew
                    : ""
                  : true
                : field.key === "connection"
                  ? "Manual"
                  : field.key === "renewalDate"
                    ? edit
                      ? typeof edit.renewalDate === "string"
                        ? edit.renewalDate
                        : ""
                        : kind === "email"
                          ? ""
                          : today
                    : field.key === "registeredOn" || field.key === "activity"
                      ? today
                      : field.key === "usage"
                        ? "Manual tracking"
                        : field.key === "identifier"
                          ? "Manual configuration"
                          : "";
      return [
        field.key,
        edit?.[field.key] ??
          (field.key === "apiProvider" ? edit?.provider : undefined) ??
          defaultValue,
      ];
    }),
  );
}

function EntityForm({
  kind,
  entity,
  onClose,
  onSave,
}: {
  kind: EntityKind;
  entity?: Entity;
  onClose: () => void;
  onSave: (values: Record<string, string | boolean>) => void;
}) {
  const { data, settings } = useWorkspace();
  const today = useToday();
  const fields = getFields(kind, data);
  const [values, setValues] = useState<Record<string, string | boolean>>(() =>
    initialValues(kind, data, entity, today, settings.currency),
  );
  const [domainHealth, setDomainHealth] = useState<DomainHealth | null>(null);
  const [checkingDomain, setCheckingDomain] = useState(false);
  const [inspectionError, setInspectionError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [calendarOpen, setCalendarOpen] = useState<string | null>(null);
  const isProviderComboboxField = (field: Field) =>
    ["provider", "apiProvider", "registrar"].includes(field.key);
  const savedProviderOptions =
    kind === "domain"
      ? data.domain.map((record) => String(record.registrar ?? ""))
      : data[kind].map((record) => String(record.provider ?? ""));
  const providerOptionsFor = (field: Field) =>
    Array.from(
      new Set([
        ...(field.options ?? []),
        ...savedProviderOptions.map((option) => option.trim()).filter(Boolean),
      ]),
    );
  const dynamicOptions = (field: Field) =>
    field.dynamic === "accounts"
      ? data.account.map((account) => ({
          value: account.id,
          label: `${account.name} · ${account.email}`,
        }))
      : field.dynamic === "domains"
        ? data.domain.map((domain) => ({
            value: domain.id,
            label: String(domain.name),
          }))
        : (field.options ?? []).map((option) => ({
            value: option,
            label: option,
          }));
  const [saving, setSaving] = useState(false);
  const providerName = String(values.provider ?? "").toLowerCase();
  const supportsApiSync = [
    "openrouter",
    "openai",
    "chatgpt",
    "anthropic",
    "claude",
  ].includes(providerName);
  const apiConnection = kind === "account" && values.connection === "API";
  const visibleFields = fields.filter((field) => {
    if (kind === "api" && field.key === "apiKey") {
      return true;
    }
    if (field.key === "apiToken")
      return apiConnection && providerName === "cloudflare";
    if (field.key === "apiKey" || field.key === "apiSecret") {
      return apiConnection && ["godaddy", "namecheap"].includes(providerName);
    }
    return true;
  });
  const hasSavedMatchingCredentials = Boolean(
    entity?.hasCredentials &&
    (kind === "api"
      ? String(entity.provider).toLowerCase() === providerName
      : entity.connection === "API" &&
        String(entity.provider).toLowerCase() === providerName),
  );
  const inspectDomain = async () => {
    const domain = String(values.name ?? "").trim();
    if (!domain) {
      setInspectionError("Enter a domain name first.");
      return;
    }
    setCheckingDomain(true);
    setInspectionError("");
    try {
      const response = await fetch(
        `/api/domains/inspect?domain=${encodeURIComponent(domain)}`,
        { cache: "no-store" },
      );
      const result = (await response.json()) as DomainHealth & {
        message?: string;
        registrar: string | null;
        registeredOn: string | null;
        expiryDate: string | null;
      };
      if (!response.ok) throw new Error(result.message ?? "Domain check failed.");
      setValues((current) => ({
        ...current,
        ...(result.registrar ? { registrar: result.registrar } : {}),
        ...(result.registeredOn ? { registeredOn: result.registeredOn } : {}),
        ...(result.expiryDate ? { renewalDate: result.expiryDate } : {}),
      }));
      setDomainHealth(result);
    } catch (reason) {
      setInspectionError(
        reason instanceof Error ? reason.message : "Domain check failed.",
      );
    } finally {
      setCheckingDomain(false);
    }
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    for (const field of visibleFields) {
      const value = values[field.key];
      if (field.required && !String(value ?? "").trim())
        nextErrors[field.key] = `${field.label} is required.`;
      if (
        ["provider", "apiProvider", "registrar"].includes(field.key) &&
        String(value ?? "").trim().length > 60
      ) {
        nextErrors[field.key] = "Name must be 60 characters or fewer.";
      }
      if (
        field.type === "email" &&
        value &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))
      )
        nextErrors[field.key] = "Enter a valid email address.";
      if (
        kind === "domain" &&
        field.key === "name" &&
        value &&
        !/^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(
          String(value),
        )
      )
        nextErrors[field.key] = "Enter a valid domain, such as example.com.";
      if (field.type === "number" && value !== "" && Number(value) < 0)
        nextErrors[field.key] = "Enter a value of 0 or greater.";
    }
    if (apiConnection && !hasSavedMatchingCredentials) {
      if (
        providerName === "cloudflare" &&
        !String(values.apiToken ?? "").trim()
      ) {
        nextErrors.apiToken = "API token is required for Cloudflare.";
      }
      if (["godaddy", "namecheap"].includes(providerName)) {
        if (!String(values.apiKey ?? "").trim())
          nextErrors.apiKey = "API key is required.";
        if (!String(values.apiSecret ?? "").trim())
          nextErrors.apiSecret = "API secret is required.";
      }
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    const normalized = { ...values };
    for (const field of fields) {
      if (["provider", "apiProvider", "registrar"].includes(field.key)) {
        normalized[field.key] = String(values[field.key] ?? "").trim();
      }
    }
    if (kind === "api" && normalized.apiProvider !== undefined) {
      normalized.provider = normalized.apiProvider;
      delete normalized.apiProvider;
    }
    if (kind === "api") {
      const apiKey = String(values.apiKey ?? "").trim();
      normalized.identifier =
        entity?.identifier ??
        (apiKey ? `••••${apiKey.slice(-4)}` : "Manual configuration");
      normalized.usage =
        entity?.usage ??
        (apiKey && supportsApiSync ? "Live API Sync" : "Manual tracking");
      normalized.activity = new Date().toISOString().slice(0, 10);
    }
    setSaving(true);
    try {
      await onSave(normalized);
    } finally {
      setSaving(false);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {visibleFields.map((field) => (
          <div
            key={field.key}
            className={field.type === "textarea" ? "sm:col-span-2" : ""}
          >
            {field.type === "switch" ? (
              <div className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2">
                <div>
                  <Label htmlFor={`field-${field.key}`}>{field.label}</Label>
                  <p className="mt-1 text-xs text-slate-500">
                    Keep this service set to renew automatically.
                  </p>
                </div>
                <Switch
                  id={`field-${field.key}`}
                  checked={Boolean(values[field.key])}
                  onCheckedChange={(checked: boolean) =>
                    setValues((current) => ({
                      ...current,
                      [field.key]: checked,
                    }))
                  }
                />
              </div>
            ) : (
              <>
                <Label htmlFor={`field-${field.key}`} className="mb-1.5 block">
                  {field.label}
                  {field.required && (
                    <span className="ml-0.5 text-red-500">*</span>
                  )}
                </Label>
                {isProviderComboboxField(field) ? (
                  <ProviderCombobox
                    value={String(values[field.key] ?? "")}
                    options={providerOptionsFor(field)}
                    placeholder={
                      field.placeholder ?? "Type or search provider..."
                    }
                    onChange={(value) =>
                      setValues((current) => ({
                        ...current,
                        [field.key]: value,
                      }))
                    }
                  />
                ) : field.type === "select" ? (
                  <Select
                    value={String(values[field.key] ?? "")}
                    onValueChange={(value: string) =>
                      setValues((current) => ({
                        ...current,
                        [field.key]: value,
                      }))
                    }
                  >
                    <SelectTrigger id={`field-${field.key}`}>
                      <SelectValue
                        placeholder={`Select ${field.label.toLowerCase()}`}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {dynamicOptions(field).map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : field.type === "textarea" ? (
                  <textarea
                    id={`field-${field.key}`}
                    value={String(values[field.key] ?? "")}
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        [field.key]: event.target.value,
                      }))
                    }
                    rows={3}
                    className="flex w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-50"
                    placeholder={field.placeholder}
                  />
                ) : field.type === "date" ? (
                  <Popover
                    open={calendarOpen === field.key}
                    onOpenChange={(open) =>
                      setCalendarOpen(open ? field.key : null)
                    }
                  >
                    <PopoverTrigger asChild>
                      <Button
                        id={`field-${field.key}`}
                        type="button"
                        variant="outline"
                        className="w-full justify-between font-normal"
                      >
                        {values[field.key]
                          ? formatDate(
                              String(values[field.key]),
                              settings.dateFormat,
                            )
                          : `Select ${field.label.toLowerCase()}`}
                        <CalendarDays className="size-4 text-slate-400" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-2">
                      <Calendar
                        selected={
                          values[field.key]
                            ? new Date(`${values[field.key]}T00:00:00`)
                            : undefined
                        }
                        onSelect={(date) => {
                          if (!date) return;
                          const month = String(date.getMonth() + 1).padStart(
                            2,
                            "0",
                          );
                          const day = String(date.getDate()).padStart(2, "0");
                          setValues((current) => ({
                            ...current,
                            [field.key]: `${date.getFullYear()}-${month}-${day}`,
                          }));
                          setCalendarOpen(null);
                        }}
                      />
                    </PopoverContent>
                  </Popover>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <Input
                        id={`field-${field.key}`}
                        type={
                          field.type === "number"
                            ? "number"
                            : (field.type ?? "text")
                        }
                        min={field.type === "number" ? "0" : undefined}
                        step={field.type === "number" ? "0.01" : undefined}
                        value={String(values[field.key] ?? "")}
                        onChange={(event) =>
                          setValues((current) => ({
                            ...current,
                            [field.key]: event.target.value,
                          }))
                        }
                        placeholder={
                          (field.key === "apiToken" ||
                            field.key === "apiKey" ||
                            field.key === "apiSecret") &&
                          hasSavedMatchingCredentials
                            ? "Saved securely; leave blank to keep current"
                            : field.placeholder
                        }
                        autoComplete={
                          field.type === "password" ? "new-password" : undefined
                        }
                      />
                      {kind === "domain" && field.key === "name" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-9 shrink-0 px-3"
                          disabled={checkingDomain}
                          onClick={() => void inspectDomain()}
                        >
                          <Sparkles className="size-3.5" />
                          {checkingDomain ? "Checking..." : "Auto-fill & Check"}
                        </Button>
                      )}
                    </div>
                    {kind === "domain" && field.key === "name" && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {domainHealth && (
                          <Badge
                            tone={
                              domainHealth.dnsResolved && domainHealth.sslValid
                                ? "success"
                                : "warning"
                            }
                          >
                            {domainHealth.dnsResolved && domainHealth.sslValid
                              ? "DNS Active · SSL Valid"
                              : "Unreachable / No SSL"}
                          </Badge>
                        )}
                        {inspectionError && (
                          <span className="text-xs text-red-600">
                            {inspectionError}
                          </span>
                        )}
                      </div>
                    )}
                  </>
                )}
                {kind === "api" && field.key === "apiKey" && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Optional: encrypted at rest; OpenAI &amp; Anthropic require
                    an Admin key for live usage sync.
                  </p>
                )}
                {errors[field.key] && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors[field.key]}
                  </p>
                )}
              </>
            )}
          </div>
        ))}
      </div>
      <Separator />
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 flex-1 pr-4 text-xs text-slate-400">
          {kind === "account"
            ? "API credentials are encrypted on the server and never returned to the browser."
            : kind === "api"
              ? "API keys are encrypted on the server. Leave the field blank to keep an existing key; Gemini can be tracked manually."
              : "Tracking record only. No provider credentials are stored."}
        </p>
        <div className="flex shrink-0 gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : entity
                ? "Save changes"
                : `Save ${pageMeta[kind].singular.toLowerCase()}`}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function QuickCreateDialog({
  kind,
  open,
  onOpenChange,
}: {
  kind: EntityKind;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { addEntity } = useWorkspace();
  const meta = pageMeta[kind];
  const save = async (values: Record<string, string | boolean>) => {
    try {
      await addEntity(kind, values);
      toast.success(`${meta.singular} added`);
      onOpenChange(false);
    } catch (reason) {
      toast.error(`Could not add ${meta.singular.toLowerCase()}`, {
        description:
          reason instanceof Error ? reason.message : "Please try again.",
      });
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add {meta.singular.toLowerCase()}</DialogTitle>
          <DialogDescription>
            This record is saved to your authenticated workspace.
          </DialogDescription>
        </DialogHeader>
        <EntityForm
          key={`quick-${kind}`}
          kind={kind}
          onClose={() => onOpenChange(false)}
          onSave={save}
        />
      </DialogContent>
    </Dialog>
  );
}

export function ResourceManager({
  kind,
  initialCreate = false,
}: {
  kind: EntityKind;
  initialCreate?: boolean;
}) {
  const {
    data,
    settings,
    loading,
    loadErrors,
    reload,
    addEntity,
    updateEntity,
    deleteEntity,
  } = useWorkspace();
  const today = useToday();
  const renewalThreshold = Number(settings.warningThreshold) || 30;
  const meta = pageMeta[kind];
  const records = data[kind];
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [domainFilter, setDomainFilter] = useState("all");
  const [sortExpiry, setSortExpiry] = useState(false);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [formOpen, setFormOpen] = useState(initialCreate);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  useEffect(() => {
    if (initialCreate) setFormOpen(true);
  }, [initialCreate]);
  const [editing, setEditing] = useState<Entity | undefined>();
  const [selected, setSelected] = useState<Entity | undefined>();
  const [renewalTarget, setRenewalTarget] = useState<Entity | undefined>();
  const [deleting, setDeleting] = useState<Entity | undefined>();
  const [syncingAccountIds, setSyncingAccountIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [syncingAllAccounts, setSyncingAllAccounts] = useState(false);
  const [syncingApiIds, setSyncingApiIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [syncingAllApis, setSyncingAllApis] = useState(false);
  const [domainHealth, setDomainHealth] = useState<Record<string, DomainHealth>>(
    {},
  );
  const [checkingDomainIds, setCheckingDomainIds] = useState<Set<string>>(
    () => new Set(),
  );
  const columns = useMemo(
    () =>
      getColumns(
        kind,
        data,
        today,
        settings.dateFormat,
        renewalThreshold,
        settings.currency,
      ),
    [
      kind,
      data,
      today,
      settings.dateFormat,
      renewalThreshold,
      settings.currency,
    ],
  );
  const providers = [
    ...new Set(
      records
        .map((record) => String(record.provider ?? record.registrar ?? ""))
        .filter(Boolean),
    ),
  ];
  const syncableAccounts = data.account.filter(canSyncAccount);
  const syncableApis = data.api.filter(canSyncApi);
  const checkDomainHealth = async (domain: Entity) => {
    const id = String(domain.id);
    setCheckingDomainIds((current) => new Set(current).add(id));
    try {
      const response = await fetch(
        `/api/domains/inspect?domain=${encodeURIComponent(String(domain.name))}`,
        { cache: "no-store" },
      );
      const result = (await response.json()) as DomainHealth & {
        message?: string;
      };
      if (!response.ok) throw new Error(result.message ?? "Domain check failed.");
      setDomainHealth((current) => ({ ...current, [id]: result }));
    } catch (reason) {
      toast.error(`Could not check ${String(domain.name)}`, {
        description:
          reason instanceof Error ? reason.message : "Please try again.",
      });
    } finally {
      setCheckingDomainIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  };
  const importCsvRows = async (rows: CsvValidRow[]): Promise<CsvImportResult> => {
    const results = await Promise.all(
      rows.map(async ({ rowNumber, values }) => {
        const importValues: Record<string, string | boolean> = { ...values };
        if (kind === "domain" && !String(importValues.accountId ?? "").trim()) {
          const registrar = String(importValues.registrar ?? "").toLowerCase();
          const account =
            data.account.find(
              (item) => String(item.provider).toLowerCase() === registrar,
            ) ?? data.account[0];
          if (!account) {
            return {
              rowNumber,
              error: "Add a provider account before importing domains.",
            };
          }
          importValues.accountId = account.id;
        }
        try {
          await addEntity(kind, importValues);
          return { rowNumber, error: null };
        } catch (reason) {
          return {
            rowNumber,
            error:
              reason instanceof Error ? reason.message : "Unable to import row.",
          };
        }
      }),
    );
    reload();
    return {
      importedRows: results
        .filter((result) => !result.error)
        .map((result) => result.rowNumber),
      rowErrors: results
        .filter((result) => result.error)
        .map((result) => ({
          rowNumber: result.rowNumber,
          errors: [result.error as string],
          values: rows.find((row) => row.rowNumber === result.rowNumber)?.values ?? {},
        })),
    };
  };
  const confirmRenewal = async (entity: Entity, values: RenewalUpdate) => {
    const costKey = kind === "subscription" ? "amount" : "cost";
    await updateEntity(kind, entity.id, {
      renewalDate: values.renewalDate,
      [costKey]: values.renewalCost,
      planName: values.planName,
      billingCycle: values.billingCycle,
      lastAlertSentAt: "",
    });
    const dateLabel = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${values.renewalDate}T00:00:00Z`));
    toast.success(
      `Renewed! Next cycle set to ${dateLabel} (${formatBillingAmount(
        values.renewalCost,
        String(entity.currency ?? settings.currency),
      )})`,
    );
  };
  const syncAccount = async (account: Entity, reloadAfterSync = true) => {
    const accountId = String(account.id);
    setSyncingAccountIds((current) => new Set(current).add(accountId));
    try {
      const result = await accountsRequests.sync(accountId);
      toast.success(
        `Synced ${result.syncedCount} domains from ${String(account.provider)}`,
      );
      if (reloadAfterSync) reload();
    } catch (reason) {
      toast.error(`Could not sync ${String(account.provider)} domains`, {
        description:
          reason instanceof Error ? reason.message : "Please try again.",
      });
      if (reloadAfterSync) reload();
    } finally {
      setSyncingAccountIds((current) => {
        const next = new Set(current);
        next.delete(accountId);
        return next;
      });
    }
  };
  const syncAllAccounts = async () => {
    setSyncingAllAccounts(true);
    for (const account of syncableAccounts) {
      await syncAccount(account, false);
    }
    reload();
    setSyncingAllAccounts(false);
  };
  const syncApi = async (configuration: Entity) => {
    const configurationId = String(configuration.id);
    setSyncingApiIds((current) => new Set(current).add(configurationId));
    try {
      await apiRequests.sync(configurationId);
      toast.success(`Synced usage for ${String(configuration.provider)}`);
    } catch (reason) {
      toast.error(`Could not sync ${String(configuration.provider)} usage`, {
        description:
          reason instanceof Error ? reason.message : "Please try again.",
      });
    } finally {
      setSyncingApiIds((current) => {
        const next = new Set(current);
        next.delete(configurationId);
        return next;
      });
    }
  };
  const syncAllApis = async () => {
    if (syncingAllApis) return;
    setSyncingAllApis(true);
    let synced = 0;
    let failed = 0;
    for (const configuration of syncableApis) {
      try {
        await apiRequests.sync(String(configuration.id));
        synced += 1;
      } catch {
        failed += 1;
      }
    }
    reload();
    setSyncingAllApis(false);
    if (failed > 0) {
      toast.error(`Synced ${synced} API configuration(s); ${failed} failed`, {
        description: "Check provider API keys and permissions.",
      });
    } else {
      toast.success(`Synced ${synced} API configuration(s)`);
    }
  };
  const filtered = records
    .filter((record) => {
      const text = Object.values(record).map(String).join(" ").toLowerCase();
      const matchesText = text.includes(query.toLowerCase());
      const provider = String(record.provider ?? record.registrar ?? "");
      const matchesFilter =
        filter === "all" ||
        (kind === "domain" && !providers.includes(filter)
          ? domainStatus(record, today, renewalThreshold) === filter
          : provider === filter);
      const matchesDomain =
        kind !== "email" ||
        domainFilter === "all" ||
        record.domainId === domainFilter;
      return matchesText && matchesFilter && matchesDomain;
    })
    .sort((a, b) =>
      sortExpiry
        ? String(a.renewalDate ?? "").localeCompare(String(b.renewalDate ?? ""))
        : 0,
    );
  const save = async (values: Record<string, string | boolean>) => {
    try {
      if (editing) {
        await updateEntity(kind, editing.id, values);
        toast.success(`${meta.singular} updated`);
      } else {
        await addEntity(kind, values);
        toast.success(`${meta.singular} added`);
      }
      setFormOpen(false);
      setEditing(undefined);
    } catch (reason) {
      toast.error(`Could not save ${meta.singular.toLowerCase()}`, {
        description:
          reason instanceof Error ? reason.message : "Please try again.",
      });
    }
  };
  const openEdit = (record: Entity) => {
    setEditing(record);
    setFormOpen(true);
  };
  const onDelete = async () => {
    if (!deleting) return;
    try {
      await deleteEntity(kind, deleting.id);
      toast.success(`${meta.singular} deleted`);
      setDeleting(undefined);
      if (selected?.id === deleting.id) setSelected(undefined);
    } catch (reason) {
      toast.error(`Could not delete ${meta.singular.toLowerCase()}`, {
        description:
          reason instanceof Error ? reason.message : "Please try again.",
      });
    }
  };
  const openCreate = () => {
    setEditing(undefined);
    setFormOpen(true);
  };
  const totalActive =
    kind === "domain"
      ? records.filter(
          (item) => domainStatus(item, today, renewalThreshold) === "Active",
        ).length
      : records.filter((item) => String(item.status ?? "Active") === "Active")
          .length;

  const summary =
    kind === "domain"
      ? [
          {
            label: "Total domains",
            value: records.length,
            detail: "Across all registrars",
            tone: "blue",
          },
          {
            label: "Active domains",
            value: records.filter(
              (item) =>
                domainStatus(item, today, renewalThreshold) === "Active",
            ).length,
            detail: `More than ${renewalThreshold} days left`,
            tone: "green",
          },
          {
            label: "Expiring soon",
            value: records.filter(
              (item) =>
                domainStatus(item, today, renewalThreshold) === "Upcoming",
            ).length,
            detail: "Renewal within 30 days",
            tone: "amber",
          },
          {
            label: "Expired",
            value: records.filter(
              (item) =>
                domainStatus(item, today, renewalThreshold) === "Expired",
            ).length,
            detail: "Needs attention",
            tone: "red",
          },
        ]
      : kind === "hosting"
        ? [
            {
              label: "Total hosting",
              value: records.length,
              detail: "Plans tracked",
              tone: "blue",
            },
            {
              label: "Active plans",
              value: totalActive,
              detail: "Currently in use",
              tone: "green",
            },
            {
              label: "Upcoming renewals",
              value: records.filter(
                (item) =>
                  daysUntil(String(item.renewalDate), today) <=
                    renewalThreshold &&
                  daysUntil(String(item.renewalDate), today) >= 0,
              ).length,
              detail: "Next 30 days",
              tone: "amber",
            },
            {
              label: "Monthly cost",
              value: formatMoney(
                records
                  .filter(
                    (item) =>
                      item.status !== "Inactive" &&
                      String(item.currency ?? "USD") === settings.currency,
                  )
                  .reduce((sum, item) => sum + monthlyCost(item), 0),
                settings.currency,
              ),
              detail: `${settings.currency} total`,
              tone: "blue",
            },
          ]
        : kind === "email"
          ? [
              {
                label: "Email accounts",
                value: records.length,
                detail: "Total mailboxes",
                tone: "blue",
              },
              {
                label: "Active accounts",
                value: records.filter((item) => item.status === "Active")
                  .length,
                detail: "Currently active",
                tone: "green",
              },
              {
                label: "Email providers",
                value: new Set(records.map((item) => item.provider)).size,
                detail: "Providers in use",
                tone: "amber",
              },
              {
                label: "Linked domains",
                value: new Set(
                  records.map((item) => item.domainId).filter(Boolean),
                ).size,
                detail: "Domains with email",
                tone: "blue",
              },
            ]
          : kind === "subscription"
            ? [
                {
                  label: "Active subscriptions",
                  value: records.filter((item) => item.status === "Active")
                    .length,
                  detail: "Current plans",
                  tone: "blue",
                },
                {
                  label: "Monthly equivalent",
                  value: formatMoney(
                    records
                      .filter(
                        (item) =>
                          item.status === "Active" &&
                          String(item.currency ?? "USD") === settings.currency,
                      )
                      .reduce((sum, item) => sum + monthlyCost(item), 0),
                    settings.currency,
                  ),
                  detail: "Estimated recurring spend",
                  tone: "green",
                },
                {
                  label: "Upcoming renewals",
                  value: records.filter(
                    (item) =>
                      daysUntil(String(item.renewalDate), today) <=
                        renewalThreshold &&
                      daysUntil(String(item.renewalDate), today) >= 0,
                  ).length,
                  detail: "Next 30 days",
                  tone: "amber",
                },
                {
                  label: "Inactive plans",
                  value: records.filter((item) => item.status !== "Active")
                    .length,
                  detail: "Paused or inactive",
                  tone: "red",
                },
              ]
            : kind === "api"
              ? [
                  {
                    label: "API providers",
                    value: new Set(records.map((item) => item.provider)).size,
                    detail: "Providers configured",
                    tone: "blue",
                  },
                  {
                    label: "Configurations",
                    value: records.length,
                    detail: "Active API keys",
                    tone: "green",
                  },
                  {
                    label: "Monthly API spend",
                    value: formatMoney(
                      records.reduce(
                        (sum, item) => sum + Number(item.cost ?? 0),
                        0,
                      ),
                      settings.currency,
                    ),
                    detail: "Current month spend",
                    tone: "amber",
                  },
                  {
                    label: "Budget alerts",
                    value: records.filter(
                      (item) => item.status === "Budget alert",
                    ).length,
                    detail: "Review these projects",
                    tone: "red",
                  },
                ]
              : [
                  {
                    label: "Provider accounts",
                    value: records.length,
                    detail: "Connected & manual",
                    tone: "blue",
                  },
                  {
                    label: "Providers",
                    value: new Set(records.map((item) => item.provider)).size,
                    detail: "Unique services",
                    tone: "green",
                  },
                  {
                    label: "Linked resources",
                    value: [
                      ...data.domain,
                      ...data.hosting,
                      ...data.email,
                      ...data.subscription,
                    ].filter((item) => item.accountId).length,
                    detail: "Across your accounts",
                    tone: "amber",
                  },
                  {
                    label: "Connection status",
                    value: `${records.filter((item) => item.connection === "API").length} API`,
                    detail: "Live provider integrations",
                    tone: "blue",
                  },
                ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <h1 className="text-[25px] font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {meta.title}
            </h1>
          </div>
          <p className="max-w-2xl text-sm text-slate-500">{meta.description}</p>
        </div>
        <div className="flex items-center gap-2">
          {kind === "api" && syncableApis.length > 0 && (
            <Button
              variant="outline"
              onClick={syncAllApis}
              disabled={syncingAllApis}
            >
              <RefreshCw
                className={`size-4 ${syncingAllApis ? "animate-spin" : ""}`}
              />
              Sync All Usage
            </Button>
          )}
          {kind === "domain" && syncableAccounts.length > 0 && (
            <Button
              variant="outline"
              onClick={syncAllAccounts}
              disabled={syncingAllAccounts}
            >
              <RefreshCw
                className={`size-4 ${syncingAllAccounts ? "animate-spin" : ""}`}
              />
              Sync Now
            </Button>
          )}
          {isCsvResourceKind(kind) && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3"
                onClick={() => exportRecordsToCsv(kind, records)}
              >
                <Download className="size-3.5" />
                Export CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3"
                onClick={() => setCsvImportOpen(true)}
              >
                <Upload className="size-3.5" />
                Import CSV
              </Button>
            </>
          )}
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            {kind === "account"
              ? "Add Account"
              : kind === "domain"
                ? "Add Domain"
                : kind === "hosting"
                  ? "Add Hosting"
                  : kind === "email"
                    ? "Add Email Account"
                    : kind === "subscription"
                      ? "Add Subscription"
                      : "Add Configuration"}
          </Button>
        </div>
      </div>
      {loadErrors[kind] && (
        <Card className="border-amber-200 bg-amber-50/60 shadow-none">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="text-sm font-medium text-amber-900">
                Could not load {meta.title.toLowerCase()}
              </p>
              <p className="mt-1 text-xs text-amber-800">
                {loadErrors[kind]} Apply the SQL migration and confirm your
                Supabase Auth session.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={reload}>
              <RefreshCw className="size-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      )}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {summary.map((item) => (
          <Card key={item.label} className="shadow-none">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {item.label}
                  </p>
                  <p className="mt-2 text-[22px] font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                    {item.value}
                  </p>
                </div>
                <span
                  className={`mt-0.5 size-2 rounded-full ${item.tone === "green" ? "bg-emerald-500" : item.tone === "amber" ? "bg-amber-500" : item.tone === "red" ? "bg-red-500" : "bg-blue-500"}`}
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-400">{item.detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="overflow-hidden shadow-none">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>
              {kind === "account"
                ? "Provider Accounts"
                : kind === "api"
                  ? "API Configurations"
                  : meta.title}
            </CardTitle>
            <p className="mt-1 text-xs text-slate-500">
              {filtered.length} {filtered.length === 1 ? "record" : "records"}{" "}
              in your workspace
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[190px] flex-1 sm:flex-none">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search records..."
                className="h-8 pl-8 text-xs"
              />
            </div>
            {kind === "domain" && (
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger className="h-8 w-[132px] text-xs">
                  <SelectValue placeholder="Filter domains" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All registrars</SelectItem>
                  {providers.map((provider) => (
                    <SelectItem value={provider} key={provider}>
                      {provider}
                    </SelectItem>
                  ))}
                  {["Active", "Upcoming", "Expired"].map((status) => (
                    <SelectItem value={status} key={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {kind !== "domain" && providers.length > 0 && (
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger className="h-8 w-[144px] text-xs">
                  <SelectValue placeholder="All providers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All providers</SelectItem>
                  {providers.map((provider) => (
                    <SelectItem value={provider} key={provider}>
                      {provider}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {kind === "email" && (
              <Select value={domainFilter} onValueChange={setDomainFilter}>
                <SelectTrigger className="h-8 w-[144px] text-xs">
                  <SelectValue placeholder="All domains" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All domains</SelectItem>
                  {data.domain.map((domain) => (
                    <SelectItem key={domain.id} value={domain.id}>
                      {String(domain.name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {kind === "domain" && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-2.5"
                onClick={() => setSortExpiry((value) => !value)}
              >
                <ArrowDownUp className="size-3.5" />
                {sortExpiry ? "Expiry ↑" : "Sort"}
              </Button>
            )}
            {kind === "account" && (
              <div className="flex rounded-md border border-slate-200 p-0.5">
                <Button
                  variant={layout === "grid" ? "secondary" : "ghost"}
                  size="icon"
                  className="size-7"
                  aria-label="Grid view"
                  onClick={() => setLayout("grid")}
                >
                  <LayoutGrid className="size-3.5" />
                </Button>
                <Button
                  variant={layout === "list" ? "secondary" : "ghost"}
                  size="icon"
                  className="size-7"
                  aria-label="List view"
                  onClick={() => setLayout("list")}
                >
                  <List className="size-3.5" />
                </Button>
              </div>
            )}
          </div>
        </div>
        {loading ? (
          <div className="space-y-3 p-4">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-3/4" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {kind === "account" ? (
                <Server className="size-5" />
              ) : kind === "domain" ? (
                <Globe2 className="size-5" />
              ) : kind === "hosting" ? (
                <Server className="size-5" />
              ) : kind === "email" ? (
                <Mail className="size-5" />
              ) : kind === "subscription" ? (
                <CreditCard className="size-5" />
              ) : (
                <KeyRound className="size-5" />
              )}
            </span>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-50">
              {kind === "account"
                ? "No provider accounts added yet"
                : kind === "domain"
                  ? "No domains added yet"
                  : kind === "hosting"
                    ? "No hosting services added yet"
                    : kind === "email"
                      ? "No email accounts added yet"
                      : kind === "subscription"
                        ? "No subscriptions added yet"
                        : "No API configurations added yet"}
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
              {query
                ? "No records match the current search or filter."
                : "Add the first record to start building this workspace view."}
            </p>
            <Button className="mt-4" size="sm" onClick={openCreate}>
              <Plus className="size-3.5" />
              {kind === "account"
                ? "Add Account"
                : kind === "domain"
                  ? "Add Domain"
                  : kind === "hosting"
                    ? "Add Hosting"
                    : kind === "email"
                      ? "Add Email Account"
                      : kind === "subscription"
                        ? "Add Subscription"
                        : "Add Configuration"}
            </Button>
          </div>
        ) : kind === "account" && layout === "grid" ? (
          <div className="grid items-stretch gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((record) => {
              const linked = [
                ...data.domain,
                ...data.hosting,
                ...data.email,
                ...data.subscription,
              ].filter((resource) => resource.accountId === record.id);
              return (
                <article
                  key={record.id}
                  className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 text-left text-slate-900 transition hover:border-blue-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-50"
                >
                  <div className="flex items-start justify-between">
                    <button
                      type="button"
                      onClick={() => setSelected(record)}
                      className="flex min-w-0 items-center gap-3 text-left"
                    >
                      <ProviderMark name={String(record.provider)} />
                      <span className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                          {String(record.name)}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {String(record.provider)}
                        </p>
                      </span>
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          aria-label="Account actions"
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onSelect={() => openEdit(record)}>
                          <Pencil className="mr-2 size-3.5" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-red-600 focus:text-red-700"
                          onSelect={() => setDeleting(record)}
                        >
                          <Trash2 className="mr-2 size-3.5" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <p className="mt-4 truncate text-xs text-slate-600">
                    {String(record.email)}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-xs text-slate-500">
                      {linked.length} linked{" "}
                      {linked.length === 1 ? "resource" : "resources"}
                    </span>
                    <Badge
                      tone={record.connection === "API" ? "blue" : "neutral"}
                    >
                      {String(record.connection ?? "Manual")}
                    </Badge>
                  </div>
                  {canSyncAccount(record) && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3 h-8 w-full"
                      disabled={syncingAccountIds.has(String(record.id))}
                      onClick={(event) => {
                        event.stopPropagation();
                        void syncAccount(record);
                      }}
                    >
                      <RefreshCw
                        className={`size-3.5 ${syncingAccountIds.has(String(record.id)) ? "animate-spin" : ""}`}
                      />
                      Sync Now
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelected(record)}
                    className="mt-2 flex w-full items-center justify-between text-left"
                  >
                    <span className="text-[11px] text-slate-400">
                      {String(record.category)}
                    </span>
                    <span className="flex items-center text-xs font-medium text-blue-700 opacity-0 transition group-hover:opacity-100">
                      View details <ChevronRight className="size-3.5" />
                    </span>
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead
                    key={column.key}
                    className={nowrapColumnKeys.has(column.key) ? "whitespace-nowrap" : ""}
                  >
                    {column.label}
                  </TableHead>
                ))}
                <TableHead className="w-64 whitespace-nowrap text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((record) => (
                <TableRow
                  key={record.id}
                  className="cursor-pointer"
                  onClick={() => setSelected(record)}
                >
                  {columns.map((column) => (
                    <TableCell
                      key={column.key}
                      className={
                        [
                          column.key === "name" ||
                          column.key === "address" ||
                          column.key === "project"
                            ? "font-medium text-slate-900 dark:text-slate-50"
                            : "",
                          nowrapColumnKeys.has(column.key) ? "whitespace-nowrap" : "",
                        ].join(" ")
                      }
                    >
                      {column.render
                        ? column.render(record)
                        : String(record[column.key] ?? "—")}
                    </TableCell>
                  ))}
                  <TableCell
                    className="whitespace-nowrap"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                      {["domain", "hosting", "email", "subscription"].includes(
                        kind,
                      ) && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2.5 text-xs"
                          onClick={() => setRenewalTarget(record)}
                        >
                          <Check className="size-3.5" />
                          Renew
                        </Button>
                      )}
                      {kind === "domain" && (
                        <div className="inline-flex items-center gap-1.5">
                          {domainHealth[String(record.id)] && (
                            <Badge
                              tone={
                                domainHealth[String(record.id)].dnsResolved &&
                                domainHealth[String(record.id)].sslValid
                                  ? "success"
                                  : "warning"
                              }
                            >
                              {domainHealth[String(record.id)].dnsResolved &&
                              domainHealth[String(record.id)].sslValid
                                ? "DNS · SSL OK"
                                : "No SSL"}
                            </Badge>
                          )}
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8 p-0"
                            title="Check DNS & SSL health"
                            aria-label="Check DNS and SSL health"
                            disabled={checkingDomainIds.has(String(record.id))}
                            onClick={() => void checkDomainHealth(record)}
                          >
                            <Globe2
                              className={`size-3.5 ${checkingDomainIds.has(String(record.id)) ? "animate-pulse" : ""}`}
                            />
                          </Button>
                        </div>
                      )}
                      {kind === "api" && canSyncApi(record) && (
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 p-0"
                          title="Sync usage"
                          aria-label="Sync usage"
                          disabled={syncingApiIds.has(String(record.id))}
                          onClick={() => void syncApi(record)}
                        >
                          <RefreshCw
                            className={`size-3.5 ${syncingApiIds.has(String(record.id)) ? "animate-spin" : ""}`}
                          />
                        </Button>
                      )}
                      {kind === "account" && canSyncAccount(record) && (
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 p-0"
                          title="Sync account"
                          aria-label="Sync account"
                          disabled={syncingAccountIds.has(String(record.id))}
                          onClick={() => void syncAccount(record)}
                        >
                          <RefreshCw
                            className={`size-3.5 ${syncingAccountIds.has(String(record.id)) ? "animate-spin" : ""}`}
                          />
                        </Button>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 p-0"
                            aria-label="Record actions"
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onSelect={() => setSelected(record)}>
                            <Eye className="mr-2 size-3.5" />
                            View details
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => openEdit(record)}>
                            <Pencil className="mr-2 size-3.5" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-red-600 focus:text-red-700"
                            onSelect={() => setDeleting(record)}
                          >
                            <Trash2 className="mr-2 size-3.5" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      {kind === "api" && records.length > 0 && (
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle>Monthly usage by project</CardTitle>
            <p className="text-xs text-slate-500">
              Live usage compared with each configured monthly budget.
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={records.map((item) => ({
                    project: String(item.project),
                    usage: Number(item.cost ?? 0),
                    budget: Number(item.budget ?? 0),
                  }))}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid vertical={false} stroke="#eef2f6" />
                  <XAxis
                    dataKey="project"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#64748b", fontSize: 10 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94a3b8", fontSize: 10 }}
                    tickFormatter={(value: number) =>
                      formatMoney(value, settings.currency)
                    }
                  />
                  <Tooltip
                    formatter={(value) =>
                      formatMoney(Number(value), settings.currency)
                    }
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="usage"
                    name="Usage"
                    fill="#2563EB"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="budget"
                    name="Budget"
                    fill="#cbd5e1"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog
        open={formOpen}
        onOpenChange={(open: boolean) => {
          setFormOpen(open);
          if (!open) setEditing(undefined);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {kind === "domain"
                ? editing
                  ? "Edit Domain"
                  : "Add Domain"
                : editing
                  ? `Edit ${meta.singular.toLowerCase()}`
                  : `Add ${meta.singular.toLowerCase()}`}
            </DialogTitle>
            <DialogDescription>
              {kind === "domain"
                ? "Track registration, renewal, and registrar details."
                : kind === "account"
                  ? "Connect Cloudflare or GoDaddy with encrypted API credentials, or keep manual tracking."
                  : kind === "api"
                    ? "Connect an API key for live usage sync or track monthly spend manually."
                    : "This record is saved to your private workspace and does not connect to the external provider."}
            </DialogDescription>
          </DialogHeader>
          <EntityForm
            key={`${kind}-${editing?.id ?? "new"}`}
            kind={kind}
            entity={editing}
            onClose={() => setFormOpen(false)}
            onSave={save}
          />
        </DialogContent>
      </Dialog>
      {isCsvResourceKind(kind) && (
        <CsvImportModal
          resourceType={kind}
          open={csvImportOpen}
          onOpenChange={setCsvImportOpen}
          onImport={importCsvRows}
        />
      )}
      {renewalTarget &&
        ["domain", "hosting", "email", "subscription"].includes(kind) && (
          <ConfirmRenewalModal
            key={renewalTarget.id}
            entity={renewalTarget}
            kind={kind as "domain" | "hosting" | "email" | "subscription"}
            open
            onOpenChange={(open) => !open && setRenewalTarget(undefined)}
            onConfirm={(values) => confirmRenewal(renewalTarget, values)}
          />
        )}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open: boolean) => !open && setSelected(undefined)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3">
              {kind === "account" && (
                <ProviderMark
                  name={String(selected?.provider ?? "DigitalHub")}
                />
              )}
              <div>
                <DialogTitle>
                  {String(
                    selected?.name ??
                      selected?.address ??
                      selected?.project ??
                      "Record details",
                  )}
                </DialogTitle>
                <DialogDescription>
                  {String(
                    selected?.provider ??
                      selected?.registrar ??
                      selected?.type ??
                      kindLabels[kind],
                  )}{" "}
                  · Private workspace record
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          {selected &&
            (kind === "account" ? (
              <AccountDetails account={selected} />
            ) : (
              <RecordDetails kind={kind} entity={selected} />
            ))}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                openEdit(selected!);
                setSelected(undefined);
              }}
            >
              <Pencil className="size-3.5" />
              Edit record
            </Button>
            <Button variant="ghost" onClick={() => setSelected(undefined)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open: boolean) => !open && setDeleting(undefined)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-red-50">
              <CircleAlert className="size-5 text-red-600" />
            </div>
            <AlertDialogTitle>
              Delete this {meta.singular.toLowerCase()}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes{" "}
              <strong className="font-medium text-slate-700">
                {String(
                  deleting?.name ??
                    deleting?.address ??
                    deleting?.project ??
                    "this record",
                )}
              </strong>{" "}
              from your workspace. Related records are not deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="mt-5 flex justify-end gap-2">
            <AlertDialogCancel onClick={() => setDeleting(undefined)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={onDelete}>
              Delete record
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );

  function AccountDetails({ account }: { account: Entity }) {
    const resources = {
      domains: data.domain.filter((item) => item.accountId === account.id),
      hosting: data.hosting.filter((item) => item.accountId === account.id),
      emails: data.email.filter((item) => item.accountId === account.id),
      subscriptions: data.subscription.filter(
        (item) => item.accountId === account.id,
      ),
    };
    const resourceTab = (title: string, items: Entity[]) => (
      <div className="space-y-2">
        {items.length ? (
          items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-md border border-slate-100 px-3 py-2.5"
            >
              <div>
                <p className="text-sm font-medium text-slate-800">
                  {String(item.name ?? item.address)}
                </p>
                <p className="text-xs text-slate-500">
                  {String(
                    item.provider ?? item.registrar ?? item.type ?? title,
                  )}
                </p>
              </div>
              <Badge tone={statusTone(String(item.status ?? "Active"))}>
                {String(
                  item.status ??
                    (item.renewalDate
                      ? domainStatus(item, today, renewalThreshold)
                      : "Active"),
                )}
              </Badge>
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-xs text-slate-500">
            No {title.toLowerCase()} linked to this account.
          </div>
        )}
      </div>
    );
    return (
      <Tabs defaultValue="overview">
        <TabsList className="h-auto w-full justify-start overflow-x-auto bg-transparent p-0">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="domains">
            Domains{" "}
            <span className="ml-1.5 text-[10px] text-slate-400">
              {resources.domains.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="hosting">
            Hosting{" "}
            <span className="ml-1.5 text-[10px] text-slate-400">
              {resources.hosting.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="emails">
            Email{" "}
            <span className="ml-1.5 text-[10px] text-slate-400">
              {resources.emails.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="subscriptions">
            Subscriptions{" "}
            <span className="ml-1.5 text-[10px] text-slate-400">
              {resources.subscriptions.length}
            </span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["Account name", account.name],
              ["Login email", account.email],
              ["Provider", account.provider],
              ["Category", account.category],
              ["Connection type", account.connection ?? "Manual"],
              [
                "Credentials",
                account.hasCredentials ? "Configured" : "Not configured",
              ],
              [
                "Last synced",
                account.lastSyncedAt
                  ? formatDate(
                      String(account.lastSyncedAt).slice(0, 10),
                      settings.dateFormat,
                    )
                  : "Never",
              ],
              ["Sync status", account.syncStatus ?? "manual"],
              ["Notes", account.notes || "—"],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-md bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">{label}</p>
                <p className="mt-1 break-words text-sm font-medium text-slate-800">
                  {String(value)}
                </p>
              </div>
            ))}
          </div>
          {canSyncAccount(account) && (
            <div className="mt-4 flex justify-end">
              <Button
                variant="outline"
                size="sm"
                disabled={syncingAccountIds.has(String(account.id))}
                onClick={() => void syncAccount(account)}
              >
                <RefreshCw
                  className={`size-3.5 ${syncingAccountIds.has(String(account.id)) ? "animate-spin" : ""}`}
                />
                Sync Now
              </Button>
            </div>
          )}
        </TabsContent>
        <TabsContent value="domains">
          {resourceTab("Domains", resources.domains)}
        </TabsContent>
        <TabsContent value="hosting">
          {resourceTab("Hosting", resources.hosting)}
        </TabsContent>
        <TabsContent value="emails">
          {resourceTab("Email accounts", resources.emails)}
        </TabsContent>
        <TabsContent value="subscriptions">
          {resourceTab("Subscriptions", resources.subscriptions)}
        </TabsContent>
      </Tabs>
    );
  }

  function RecordDetails({
    kind: recordKind,
    entity,
  }: {
    kind: EntityKind;
    entity: Entity;
  }) {
    const fields = getFields(recordKind, data).filter(
      (field) => field.key !== "notes" || entity.notes,
    );
    const related =
      recordKind === "domain"
        ? [
            ...data.hosting
              .filter((item) => item.domainId === entity.id)
              .map((item) => `Hosting · ${String(item.name)}`),
            ...data.email
              .filter((item) => item.domainId === entity.id)
              .map((item) => `Email · ${String(item.address)}`),
          ]
        : [];
    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map((field) => (
            <div key={field.key} className="rounded-md bg-slate-50 p-3">
              <p className="text-[11px] text-slate-500">{field.label}</p>
              <p className="mt-1 break-words text-sm font-medium text-slate-800">
                {field.key === "renewalDate" ||
                field.key === "registeredOn" ||
                field.key === "activity"
                  ? formatDate(
                      String(entity[field.key] ?? ""),
                      settings.dateFormat,
                    )
                  : valueLabel(field, entity[field.key], data)}
              </p>
            </div>
          ))}
        </div>
        {related.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-medium text-slate-700">
              Associated services
            </p>
            <div className="space-y-1.5">
              {related.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 rounded-md border border-slate-100 px-3 py-2 text-xs text-slate-600"
                >
                  <ExternalLink className="size-3.5 text-slate-400" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        )}
        {recordKind === "api" && (
          <p className="rounded-md bg-blue-50 px-3 py-2 text-xs text-blue-800">
            Usage and costs update through live provider sync when API
            credentials are configured.
          </p>
        )}
      </div>
    );
  }
}
