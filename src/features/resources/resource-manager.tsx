"use client";

import { useMemo } from "react";
import { toast } from "sonner";
import {
  ArrowDownUp,
  ChevronRight,
  CircleAlert,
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
  CreditCard,
  Trash2,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from "@/components/ui/primitives";
import {
  ConfirmRenewalModal,
  type RenewalUpdate,
} from "@/features/resources/components/confirm-renewal-modal";
import { ResourceFormModal } from "@/features/resources/components/ResourceFormModal";
import { ResourceTable, type ResourceColumn } from "@/features/resources/components/ResourceTable";
import { ResourceToolbar } from "@/features/resources/components/ResourceToolbar";
import { ResourceAccountDetails } from "@/features/resources/components/ResourceAccountDetails";
import { ResourceRecordDetails } from "@/features/resources/components/ResourceRecordDetails";
import { ResourceSummary } from "@/features/resources/components/ResourceSummary";
import { useResourceManager, type DomainHealth } from "@/features/resources/hooks/useResourceManager";
import { getResourceSummary } from "@/features/resources/resource-summary-data";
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
import { formatBillingAmount } from "@/lib/billing";
import { accountsRequests } from "@/features/accounts/api/accounts-requests";
import { apiRequests } from "@/features/api-management/api/api-requests";
import { useToday } from "@/lib/use-today";
import {
  kindLabels,
  pageMeta,
} from "@/lib/entity-config";
import type { Entity, EntityKind } from "@/types";

type Column = ResourceColumn;

function isCsvResourceKind(kind: EntityKind): kind is CsvResourceType {
  return ["domain", "hosting", "email", "subscription"].includes(kind);
}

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
    <ResourceFormModal
      kind={kind}
      open={open}
      onOpenChange={onOpenChange}
      entity={undefined}
      onSave={save}
      description="This record is saved to your authenticated workspace."
    />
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
  const {
    query, setQuery, filter, setFilter, domainFilter, setDomainFilter,
    sortExpiry, setSortExpiry, layout, setLayout, formOpen, setFormOpen,
    csvImportOpen, setCsvImportOpen, editing, setEditing, selected, setSelected,
    renewalTarget, setRenewalTarget, deleting, setDeleting, syncingAccountIds,
    setSyncingAccountIds, syncingAllAccounts, setSyncingAllAccounts,
    syncingApiIds, setSyncingApiIds, syncingAllApis, setSyncingAllApis,
    domainHealth, setDomainHealth, checkingDomainIds, setCheckingDomainIds,
    providers, filtered, syncableAccounts, syncableApis,
  } = useResourceManager({
    kind,
    initialCreate,
    records,
    data,
    today,
    threshold: renewalThreshold,
  });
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
  const summary = getResourceSummary(
    kind,
    records,
    data,
    today,
    renewalThreshold,
    settings.currency,
  );

  return (
    <div className="space-y-6">
      <ResourceToolbar
        kind={kind}
        syncableAccounts={syncableAccounts.length > 0}
        syncingAllAccounts={syncingAllAccounts}
        syncableApis={syncableApis.length > 0}
        syncingAllApis={syncingAllApis}
        onSyncAccounts={() => void syncAllAccounts()}
        onSyncApis={() => void syncAllApis()}
        onExport={() => {
          if (isCsvResourceKind(kind)) exportRecordsToCsv(kind, records);
        }}
        onImport={() => setCsvImportOpen(true)}
        onCreate={openCreate}
      />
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
      <ResourceSummary items={summary} />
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
          <ResourceTable
            columns={columns}
            records={filtered}
            kind={kind}
            domainHealth={domainHealth}
            checkingDomainIds={checkingDomainIds}
            syncingApiIds={syncingApiIds}
            syncingAccountIds={syncingAccountIds}
            canSyncApi={canSyncApi}
            canSyncAccount={canSyncAccount}
            onSelect={setSelected}
            onEdit={openEdit}
            onDelete={setDeleting}
            onRenew={setRenewalTarget}
            onCheckDomain={(domain) => void checkDomainHealth(domain)}
            onSyncApi={(configuration) => void syncApi(configuration)}
            onSyncAccount={(account) => void syncAccount(account)}
          />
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

      <ResourceFormModal
        kind={kind}
        entity={editing}
        open={formOpen}
        onSave={save}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(undefined);
        }}
      />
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
              <ResourceAccountDetails
                account={selected}
                data={data}
                dateFormat={settings.dateFormat}
                today={today}
                threshold={renewalThreshold}
                syncing={syncingAccountIds.has(String(selected.id))}
                canSync={canSyncAccount(selected)}
                statusTone={statusTone}
                onSync={() => void syncAccount(selected)}
              />
            ) : (
              <ResourceRecordDetails
                kind={kind}
                entity={selected}
                data={data}
                dateFormat={settings.dateFormat}
              />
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

}
