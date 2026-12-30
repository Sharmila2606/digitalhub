"use client";

import { startTransition, useEffect, useMemo, useState } from "react";
import { daysUntil } from "@/lib/utils";
import type { Entity, EntityKind, WorkspaceData } from "@/types";

export type DomainHealth = {
  dnsResolved: boolean;
  sslValid: boolean;
  sslExpiryDate: string | null;
};

export function useResourceManager({
  kind,
  initialCreate,
  records,
  data,
  today,
  threshold,
}: {
  kind: EntityKind;
  initialCreate: boolean;
  records: Entity[];
  data: WorkspaceData;
  today: string;
  threshold: number;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [domainFilter, setDomainFilter] = useState("all");
  const [sortExpiry, setSortExpiry] = useState(false);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [formOpen, setFormOpen] = useState(initialCreate);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [editing, setEditing] = useState<Entity | undefined>();
  const [selected, setSelected] = useState<Entity | undefined>();
  const [renewalTarget, setRenewalTarget] = useState<Entity | undefined>();
  const [deleting, setDeleting] = useState<Entity | undefined>();
  const [syncingAccountIds, setSyncingAccountIds] = useState<Set<string>>(() => new Set());
  const [syncingAllAccounts, setSyncingAllAccounts] = useState(false);
  const [syncingApiIds, setSyncingApiIds] = useState<Set<string>>(() => new Set());
  const [syncingAllApis, setSyncingAllApis] = useState(false);
  const [domainHealth, setDomainHealth] = useState<Record<string, DomainHealth>>({});
  const [checkingDomainIds, setCheckingDomainIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (initialCreate) startTransition(() => setFormOpen(true));
  }, [initialCreate]);

  const providers = useMemo(
    () => [...new Set(records.map((record) => String(record.provider ?? record.registrar ?? "")).filter(Boolean))],
    [records],
  );
  const filtered = useMemo(
    () => records
      .filter((record) => {
        const text = Object.values(record).map(String).join(" ").toLowerCase();
        const matchesText = text.includes(query.toLowerCase());
        const provider = String(record.provider ?? record.registrar ?? "");
        const matchesFilter = filter === "all" || (
          kind === "domain" && !providers.includes(filter)
            ? domainStatus(record, today, threshold) === filter
            : provider === filter
        );
        const matchesDomain = kind !== "email" || domainFilter === "all" || record.domainId === domainFilter;
        return matchesText && matchesFilter && matchesDomain;
      })
      .sort((left, right) => sortExpiry
        ? String(left.renewalDate ?? "").localeCompare(String(right.renewalDate ?? ""))
        : 0),
    [records, query, filter, providers, kind, today, threshold, domainFilter, sortExpiry],
  );

  return {
    query, setQuery, filter, setFilter, domainFilter, setDomainFilter,
    sortExpiry, setSortExpiry, layout, setLayout, formOpen, setFormOpen,
    csvImportOpen, setCsvImportOpen, editing, setEditing, selected, setSelected,
    renewalTarget, setRenewalTarget, deleting, setDeleting, syncingAccountIds,
    setSyncingAccountIds, syncingAllAccounts, setSyncingAllAccounts,
    syncingApiIds, setSyncingApiIds, syncingAllApis, setSyncingAllApis,
    domainHealth, setDomainHealth, checkingDomainIds, setCheckingDomainIds,
    providers, filtered,
    syncableAccounts: data.account.filter(canSyncAccount),
    syncableApis: data.api.filter(canSyncApi),
  };
}

function domainStatus(entity: Entity, today: string, threshold: number) {
  if (!entity.renewalDate) return "Unknown";
  const days = daysUntil(String(entity.renewalDate), today);
  if (!Number.isFinite(days)) return "Unknown";
  return days < 0 ? "Expired" : days <= threshold ? "Upcoming" : "Active";
}

function canSyncAccount(account: Entity) {
  return account.connection === "API" && account.hasCredentials === true &&
    ["cloudflare", "godaddy"].includes(String(account.provider).toLowerCase());
}

function canSyncApi(configuration: Entity) {
  return configuration.hasCredentials === true &&
    ["openrouter", "openai", "chatgpt", "anthropic", "claude"].includes(
      String(configuration.provider).toLowerCase(),
    );
}
