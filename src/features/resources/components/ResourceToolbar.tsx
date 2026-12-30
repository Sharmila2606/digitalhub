"use client";

import { Download, Plus, RefreshCw, Upload } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { pageMeta } from "@/lib/entity-config";
import type { EntityKind } from "@/types";

export function ResourceToolbar({
  kind,
  syncableAccounts,
  syncingAllAccounts,
  syncableApis,
  syncingAllApis,
  onSyncAccounts,
  onSyncApis,
  onExport,
  onImport,
  onCreate,
}: {
  kind: EntityKind;
  syncableAccounts: boolean;
  syncingAllAccounts: boolean;
  syncableApis: boolean;
  syncingAllApis: boolean;
  onSyncAccounts: () => void;
  onSyncApis: () => void;
  onExport: () => void;
  onImport: () => void;
  onCreate: () => void;
}) {
  const canCsv = ["domain", "hosting", "email", "subscription"].includes(kind);
  const addLabel =
    kind === "account"
      ? "Add Account"
      : kind === "domain"
        ? "Add Domain"
        : kind === "hosting"
          ? "Add Hosting"
          : kind === "email"
            ? "Add Email Account"
            : kind === "subscription"
              ? "Add Subscription"
              : "Add Configuration";

  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="mb-2 text-[25px] font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          {pageMeta[kind].title}
        </h1>
        <p className="max-w-2xl text-sm text-slate-500">
          {pageMeta[kind].description}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {kind === "api" && syncableApis && (
          <Button variant="outline" onClick={onSyncApis} disabled={syncingAllApis}>
            <RefreshCw className={`size-4 ${syncingAllApis ? "animate-spin" : ""}`} />
            Sync All Usage
          </Button>
        )}
        {kind === "domain" && syncableAccounts && (
          <Button variant="outline" onClick={onSyncAccounts} disabled={syncingAllAccounts}>
            <RefreshCw className={`size-4 ${syncingAllAccounts ? "animate-spin" : ""}`} />
            Sync Now
          </Button>
        )}
        {canCsv && (
          <>
            <Button variant="outline" size="sm" className="h-9 px-3" onClick={onExport}>
              <Download className="size-3.5" /> Export CSV
            </Button>
            <Button variant="outline" size="sm" className="h-9 px-3" onClick={onImport}>
              <Upload className="size-3.5" /> Import CSV
            </Button>
          </>
        )}
        <Button onClick={onCreate}>
          <Plus className="size-4" /> {addLabel}
        </Button>
      </div>
    </div>
  );
}
