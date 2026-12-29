"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  Check,
  CreditCard,
  Globe2,
  Mail,
  Plus,
  RefreshCw,
  Server,
  Users,
  Wallet,
} from "lucide-react";
import { QuickCreateDialog } from "@/features/resources";
import { useWorkspace } from "@/components/workspace-provider";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Skeleton,
} from "@/components/ui/primitives";
import { formatMoney, daysUntil } from "@/lib/utils";
import { monthlyBurn } from "@/lib/billing";
import { convertCurrency, type FxCurrency } from "@/lib/fx-rates";
import { useToday } from "@/lib/use-today";
import {
  DashboardMetrics,
  type DashboardMetric,
} from "@/features/dashboard/components/dashboard-metrics";
import {
  UpcomingRenewals,
  type RenewalRow,
} from "@/features/dashboard/components/upcoming-renewals";
import {
  SpendingChart,
  type SpendingDatum,
} from "@/features/dashboard/components/spending-chart";
import { ProviderSummary } from "@/features/dashboard/components/provider-summary";
import {
  QuickActions,
  type QuickAction,
} from "@/features/dashboard/components/quick-actions";
import { accountsRequests } from "@/features/accounts/api/accounts-requests";
import { apiRequests } from "@/features/api-management/api/api-requests";
import type { EntityKind } from "@/types";

const quickActions: QuickAction[] = [
  { label: "Provider account", kind: "account" },
  { label: "Domain", kind: "domain" },
  { label: "Hosting service", kind: "hosting" },
  { label: "Subscription", kind: "subscription" },
];

type FxRateState = {
  usdToInr: number;
  updatedAt: string;
  isFallback: boolean;
};

function fxCurrency(value: unknown): FxCurrency {
  return String(value ?? "USD").toUpperCase() === "INR" ? "INR" : "USD";
}

export default function DashboardPage() {
  const router = useRouter();
  const { data, settings, loading, loadErrors, reload } = useWorkspace();
  const today = useToday();
  const renewalThreshold = Number(settings.warningThreshold) || 30;
  const [dialogKind, setDialogKind] = useState<EntityKind | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [fxRate, setFxRate] = useState<FxRateState>({
    usdToInr: 85,
    updatedAt: "",
    isFallback: true,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/fx-rate")
      .then(async (response) => {
        if (!response.ok) throw new Error("FX rate request failed.");
        return (await response.json()) as FxRateState;
      })
      .then((rate) => {
        if (active) setFxRate(rate);
      })
      .catch(() => {
        if (active) setFxRate({ usdToInr: 85, updatedAt: "", isFallback: true });
      });
    return () => {
      active = false;
    };
  }, []);

  const syncAll = async () => {
    if (syncing) return;
    setSyncing(true);
    let synced = 0;
    let failed = 0;

    for (const account of data.account) {
      if (
        account.connection !== "API" ||
        account.hasCredentials !== true ||
        !["cloudflare", "godaddy"].includes(
          String(account.provider).toLowerCase(),
        )
      )
        continue;
      try {
        await accountsRequests.sync(String(account.id));
        synced += 1;
      } catch {
        failed += 1;
      }
    }

    for (const configuration of data.api) {
      if (
        configuration.hasCredentials !== true ||
        !["openrouter", "openai", "chatgpt", "anthropic", "claude"].includes(
          String(configuration.provider).toLowerCase(),
        )
      )
        continue;
      try {
        await apiRequests.sync(String(configuration.id));
        synced += 1;
      } catch {
        failed += 1;
      }
    }

    reload();
    setSyncing(false);
    if (failed > 0) {
      toast.error(`Synced ${synced} integration(s); ${failed} failed`, {
        description: "Check provider API keys and permissions.",
      });
    } else {
      toast.success(`Synced ${synced} integration(s)`);
    }
  };

  const openCreate = (kind: EntityKind) => {
    const href: Record<EntityKind, string> = {
      account: "/dashboard/accounts?action=create",
      domain: "/dashboard/domains?action=create",
      hosting: "/dashboard/hosting?action=create",
      email: "/dashboard/emails?action=create",
      subscription: "/dashboard/subscriptions?action=create",
      api: "/dashboard/api-management?action=create",
    };
    router.push(href[kind]);
  };

  const targetCurrency = fxCurrency(settings.currency);
  const convertExpense = (amount: number, currency: unknown = "USD") =>
    convertCurrency(amount, fxCurrency(currency), targetCurrency, fxRate.usdToInr);
  const subscriptionMonthly = data.subscription
    .filter(
      (item) => item.status === "Active",
    )
    .reduce(
      (sum, item) =>
        sum + convertExpense(
          monthlyBurn(String(item.amount), item.billingCycle),
          item.currency,
        ),
      0,
    );
  const hostingMonthly = data.hosting
    .filter((item) => item.status === "Active")
    .reduce(
      (sum, item) =>
        sum + convertExpense(
          monthlyBurn(String(item.cost), item.billingCycle),
          item.currency,
        ),
      0,
    );
  const emailMonthly = data.email
    .filter((item) => String(item.status ?? "Active") === "Active")
    .reduce(
      (sum, item) =>
        sum + convertExpense(
          monthlyBurn(String(item.cost ?? 0), item.billingCycle),
          item.currency ?? settings.currency,
        ),
      0,
    );
  const apiMonthly = data.api.reduce(
    (sum, item) => sum + convertExpense(Number(item.cost ?? 0), "USD"),
    0,
  );
  const domainMonthly = data.domain.reduce(
      (sum, item) =>
        sum + convertExpense(
          monthlyBurn(String(item.cost), item.billingCycle ?? "Yearly"),
          item.currency,
        ),
      0,
    );
  const monthlySpend =
    subscriptionMonthly + hostingMonthly + emailMonthly + apiMonthly + domainMonthly;
  const chartData: SpendingDatum[] = [
    { category: "Domains", amount: Math.round(domainMonthly * 100) / 100 },
    { category: "Hosting", amount: Math.round(hostingMonthly * 100) / 100 },
    { category: "Email", amount: Math.round(emailMonthly * 100) / 100 },
    {
      category: "Subscriptions",
      amount: Math.round(subscriptionMonthly * 100) / 100,
    },
    { category: "API usage", amount: Math.round(apiMonthly * 100) / 100 },
  ];
  const upcoming = useMemo<RenewalRow[]>(
    () =>
      [...data.domain, ...data.hosting, ...data.email, ...data.subscription]
        .filter((item) => item.renewalDate)
        .map((item) => ({
          id: item.id,
          kind: item.kind,
            name: String(item.name ?? item.address),
          category:
            item.kind === "domain"
              ? "Domain"
              : item.kind === "hosting"
                ? "Hosting"
                  : item.kind === "email"
                    ? "Email"
                    : "Subscription",
          providerName: String(item.provider ?? item.registrar),
          renewalDate: String(item.renewalDate),
          days: daysUntil(String(item.renewalDate), today),
            amount: Number(item.kind === "subscription" ? item.amount ?? 0 : item.cost ?? 0),
            currency: fxCurrency(item.currency ?? (item.kind === "email" ? settings.currency : "USD")),
        }))
        .filter((item) => item.days <= 90)
        .sort((a, b) => a.days - b.days)
        .slice(0, 6),
    [data, today, settings.currency],
  );
  const providerCountMap = new Map<
    string,
    { provider: string; count: number }
  >();
  for (const item of Object.values(data).flat()) {
    const provider = String(item.provider ?? item.registrar ?? "").trim();
    if (!provider) continue;
    const existing = providerCountMap.get(provider.toLowerCase());
    if (existing) {
      existing.count += 1;
    } else {
      providerCountMap.set(provider.toLowerCase(), { provider, count: 1 });
    }
  }
  const providerCounts = providerCountMap.size
    ? [...providerCountMap.values()].sort((a, b) => b.count - a.count)
    : ["GoDaddy", "Hostinger", "Zoho Mail", "OpenAI"].map((provider) => ({
        provider,
        count: 0,
      }));
  const metrics: DashboardMetric[] = [
    {
      label: "Provider accounts",
      value: data.account.length,
      note: "Connected & manual",
      icon: Users,
      tone: "blue",
    },
    {
      label: "Total domains",
      value: data.domain.length,
      note: "Across all registrars",
      icon: Globe2,
      tone: "cyan",
    },
    {
      label: "Active hosting",
      value: data.hosting.filter((item) => item.status === "Active").length,
      note: "Active hosting plans",
      icon: Server,
      tone: "violet",
    },
    {
      label: "Email accounts",
      value: data.email.length,
      note: "Active mailboxes",
      icon: Mail,
      tone: "green",
    },
    {
      label: "Subscriptions",
      value: data.subscription.filter((item) => item.status === "Active")
        .length,
      note: "Active plans",
      icon: CreditCard,
      tone: "amber",
    },
    {
      label: "True Monthly Burn",
      value: formatMoney(monthlySpend, targetCurrency),
      note: "Estimated monthly spend",
      badge: `Unified in ${targetCurrency} (${targetCurrency === "INR" ? "₹" : "$"})`,
      caption: `1 USD ≈ ₹${fxRate.usdToInr.toFixed(2)}${fxRate.isFallback ? " · fallback rate" : ""}`,
      icon: Wallet,
      tone: "slate",
    },
  ];

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Workspace Overview
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-1 flex items-center gap-2 text-xs text-slate-400">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Updated just now
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void syncAll()}
            disabled={syncing}
          >
            <RefreshCw className={`size-4 ${syncing ? "animate-spin" : ""}`} />
            Sync all
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                className="bg-blue-600 text-white hover:bg-blue-700"
              >
                <Plus className="size-4" />
                Add asset
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onSelect={() => openCreate("account")}>
                Add Provider Account
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => openCreate("domain")}>
                Add Domain
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => openCreate("hosting")}>
                Add Hosting
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => openCreate("email")}>
                Add Email Account
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => openCreate("subscription")}>
                Add Subscription
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => openCreate("api")}>
                Add API Config
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      {loading ? (
        <section
          className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6"
          aria-label="Loading workspace data"
        >
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-[138px] rounded-lg" />
          ))}
        </section>
      ) : (
        <>
          {Object.keys(loadErrors).length > 0 && (
            <div
              role="alert"
              className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
            >
              Some workspace data could not be loaded. Check the Supabase
              migration and retry from the affected management page.
            </div>
          )}
          <DashboardMetrics metrics={metrics} />
          <section className="grid min-w-0 gap-5 xl:grid-cols-[1.55fr_1fr]">
            <UpcomingRenewals
              items={upcoming}
              threshold={renewalThreshold}
              dateFormat={settings.dateFormat}
              targetCurrency={targetCurrency}
              usdToInr={fxRate.usdToInr}
            />
            <SpendingChart data={chartData} currency={targetCurrency} />
          </section>
          <section className="grid min-w-0 gap-5 xl:grid-cols-[1.25fr_1fr]">
            <ProviderSummary providers={providerCounts} />
            <QuickActions actions={quickActions} onSelect={setDialogKind} />
          </section>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-emerald-50">
                <Check className="size-3.5 text-emerald-700" />
              </span>
              <p className="text-xs text-slate-600">
                Your workspace is ready. Records are saved to your account.
              </p>
            </div>
            <Link
              href="/dashboard/settings"
              className="flex items-center gap-1 text-xs font-medium text-blue-700"
            >
              Workspace settings <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </>
      )}
      {quickActions.map(({ kind }) => (
        <QuickCreateDialog
          key={kind}
          kind={kind}
          open={dialogKind === kind}
          onOpenChange={(open) => !open && setDialogKind(null)}
        />
      ))}
    </div>
  );
}
