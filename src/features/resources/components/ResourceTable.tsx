"use client";

import {
  Check,
  Eye,
  Globe2,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/primitives";
import type { Entity, EntityKind } from "@/types";

export type ResourceColumn = {
  label: string;
  key: string;
  render?: (entity: Entity) => React.ReactNode;
  sort?: string;
};

const nowrapColumnKeys = new Set([
  "cost",
  "amount",
  "renewalDate",
  "activity",
  "days",
  "autoRenew",
  "status",
]);

type DomainHealth = {
  dnsResolved: boolean;
  sslValid: boolean;
  sslExpiryDate: string | null;
};

export function ResourceTable({
  columns,
  records,
  kind,
  domainHealth,
  checkingDomainIds,
  syncingApiIds,
  syncingAccountIds,
  canSyncApi,
  canSyncAccount,
  onSelect,
  onEdit,
  onDelete,
  onRenew,
  onCheckDomain,
  onSyncApi,
  onSyncAccount,
}: {
  columns: ResourceColumn[];
  records: Entity[];
  kind: EntityKind;
  domainHealth: Record<string, DomainHealth>;
  checkingDomainIds: Set<string>;
  syncingApiIds: Set<string>;
  syncingAccountIds: Set<string>;
  canSyncApi: (entity: Entity) => boolean;
  canSyncAccount: (entity: Entity) => boolean;
  onSelect: (entity: Entity) => void;
  onEdit: (entity: Entity) => void;
  onDelete: (entity: Entity) => void;
  onRenew: (entity: Entity) => void;
  onCheckDomain: (entity: Entity) => void;
  onSyncApi: (entity: Entity) => void;
  onSyncAccount: (entity: Entity) => void;
}) {
  return (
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
        {records.map((record) => (
          <TableRow
            key={record.id}
            className="cursor-pointer"
            onClick={() => onSelect(record)}
          >
            {columns.map((column) => (
              <TableCell
                key={column.key}
                className={[
                  ["name", "address", "project"].includes(column.key)
                    ? "font-medium text-slate-900 dark:text-slate-50"
                    : "",
                  nowrapColumnKeys.has(column.key) ? "whitespace-nowrap" : "",
                ].join(" ")}
              >
                {column.render
                  ? column.render(record)
                  : String(record[column.key] ?? "—")}
              </TableCell>
            ))}
            <TableCell className="whitespace-nowrap" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                {["domain", "hosting", "email", "subscription"].includes(kind) && (
                  <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs" onClick={() => onRenew(record)}>
                    <Check className="size-3.5" /> Renew
                  </Button>
                )}
                {kind === "domain" && (
                  <div className="inline-flex items-center gap-1.5">
                    {domainHealth[String(record.id)] && (
                      <Badge tone={domainHealth[String(record.id)].dnsResolved && domainHealth[String(record.id)].sslValid ? "success" : "warning"}>
                        {domainHealth[String(record.id)].dnsResolved && domainHealth[String(record.id)].sslValid ? "DNS · SSL OK" : "No SSL"}
                      </Badge>
                    )}
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 p-0"
                      title="Check DNS & SSL health"
                      aria-label="Check DNS and SSL health"
                      disabled={checkingDomainIds.has(String(record.id))}
                      onClick={() => onCheckDomain(record)}
                    >
                      <Globe2 className={`size-3.5 ${checkingDomainIds.has(String(record.id)) ? "animate-pulse" : ""}`} />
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
                    onClick={() => onSyncApi(record)}
                  >
                    <RefreshCw className={`size-3.5 ${syncingApiIds.has(String(record.id)) ? "animate-spin" : ""}`} />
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
                    onClick={() => onSyncAccount(record)}
                  >
                    <RefreshCw className={`size-3.5 ${syncingAccountIds.has(String(record.id)) ? "animate-spin" : ""}`} />
                  </Button>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 p-0" aria-label="Record actions">
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onSelect={() => onSelect(record)}><Eye className="mr-2 size-3.5" />View details</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => onEdit(record)}><Pencil className="mr-2 size-3.5" />Edit</DropdownMenuItem>
                    <DropdownMenuItem className="text-red-600 focus:text-red-700" onSelect={() => onDelete(record)}>
                      <Trash2 className="mr-2 size-3.5" />Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
