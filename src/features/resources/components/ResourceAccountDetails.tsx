"use client";

import { RefreshCw } from "lucide-react";
import {
  Badge,
  Button,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/primitives";
import { daysUntil, formatDate } from "@/lib/utils";
import type { Entity, WorkspaceData } from "@/types";

type StatusTone = "neutral" | "success" | "warning" | "danger" | "blue";

type Props = {
  account: Entity;
  data: WorkspaceData;
  dateFormat: string;
  today: string;
  threshold: number;
  syncing: boolean;
  canSync: boolean;
  statusTone: (value: string) => StatusTone;
  onSync: () => void;
};

export function ResourceAccountDetails({
  account,
  data,
  dateFormat,
  today,
  threshold,
  syncing,
  canSync,
  statusTone,
  onSync,
}: Props) {
  const resources = {
    domains: data.domain.filter((item) => item.accountId === account.id),
    hosting: data.hosting.filter((item) => item.accountId === account.id),
    emails: data.email.filter((item) => item.accountId === account.id),
    subscriptions: data.subscription.filter((item) => item.accountId === account.id),
  };
  const resourceTab = (title: string, items: Entity[]) => (
    <div className="space-y-2">
      {items.length ? items.map((item) => {
        const status = String(item.status ?? (item.renewalDate
          ? daysUntil(String(item.renewalDate), today) < 0
            ? "Expired"
            : daysUntil(String(item.renewalDate), today) <= threshold
              ? "Upcoming"
              : "Active"
          : "Active"));
        return (
          <div key={item.id} className="flex items-center justify-between rounded-md border border-slate-100 px-3 py-2.5">
            <div>
              <p className="text-sm font-medium text-slate-800">{String(item.name ?? item.address)}</p>
              <p className="text-xs text-slate-500">{String(item.provider ?? item.registrar ?? item.type ?? title)}</p>
            </div>
            <Badge tone={statusTone(String(item.status ?? "Active"))}>{status}</Badge>
          </div>
        );
      }) : (
        <div className="py-8 text-center text-xs text-slate-500">No {title.toLowerCase()} linked to this account.</div>
      )}
    </div>
  );

  return (
    <Tabs defaultValue="overview">
      <TabsList className="h-auto w-full justify-start overflow-x-auto bg-transparent p-0">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="domains">Domains <span className="ml-1.5 text-[10px] text-slate-400">{resources.domains.length}</span></TabsTrigger>
        <TabsTrigger value="hosting">Hosting <span className="ml-1.5 text-[10px] text-slate-400">{resources.hosting.length}</span></TabsTrigger>
        <TabsTrigger value="emails">Email <span className="ml-1.5 text-[10px] text-slate-400">{resources.emails.length}</span></TabsTrigger>
        <TabsTrigger value="subscriptions">Subscriptions <span className="ml-1.5 text-[10px] text-slate-400">{resources.subscriptions.length}</span></TabsTrigger>
      </TabsList>
      <TabsContent value="overview">
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["Account name", account.name], ["Login email", account.email],
            ["Provider", account.provider], ["Category", account.category],
            ["Connection type", account.connection ?? "Manual"],
            ["Credentials", account.hasCredentials ? "Configured" : "Not configured"],
            ["Last synced", account.lastSyncedAt ? formatDate(String(account.lastSyncedAt).slice(0, 10), dateFormat) : "Never"],
            ["Sync status", account.syncStatus ?? "manual"], ["Notes", account.notes || "—"],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-md bg-slate-50 p-3">
              <p className="text-[11px] text-slate-500">{label}</p>
              <p className="mt-1 break-words text-sm font-medium text-slate-800">{String(value)}</p>
            </div>
          ))}
        </div>
        {canSync && <div className="mt-4 flex justify-end"><Button variant="outline" size="sm" disabled={syncing} onClick={onSync}><RefreshCw className={`size-3.5 ${syncing ? "animate-spin" : ""}`} />Sync Now</Button></div>}
      </TabsContent>
      <TabsContent value="domains">{resourceTab("Domains", resources.domains)}</TabsContent>
      <TabsContent value="hosting">{resourceTab("Hosting", resources.hosting)}</TabsContent>
      <TabsContent value="emails">{resourceTab("Email accounts", resources.emails)}</TabsContent>
      <TabsContent value="subscriptions">{resourceTab("Subscriptions", resources.subscriptions)}</TabsContent>
    </Tabs>
  );
}
