"use client";

import { ExternalLink } from "lucide-react";
import { getFields, valueLabel } from "@/lib/entity-config";
import { formatDate } from "@/lib/utils";
import type { Entity, EntityKind, WorkspaceData } from "@/types";

export function ResourceRecordDetails({
  kind,
  entity,
  data,
  dateFormat,
}: {
  kind: EntityKind;
  entity: Entity;
  data: WorkspaceData;
  dateFormat: string;
}) {
  const fields = getFields(kind, data).filter(
    (field) => field.key !== "notes" || entity.notes,
  );
  const related = kind === "domain"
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
              {["renewalDate", "registeredOn", "activity"].includes(field.key)
                ? formatDate(String(entity[field.key] ?? ""), dateFormat)
                : valueLabel(field, entity[field.key], data)}
            </p>
          </div>
        ))}
      </div>
      {related.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium text-slate-700">Associated services</p>
          <div className="space-y-1.5">
            {related.map((item) => (
              <div key={item} className="flex items-center gap-2 rounded-md border border-slate-100 px-3 py-2 text-xs text-slate-600">
                <ExternalLink className="size-3.5 text-slate-400" />{item}
              </div>
            ))}
          </div>
        </div>
      )}
      {kind === "api" && (
        <p className="rounded-md bg-blue-50 px-3 py-2 text-xs text-blue-800">
          Usage and costs update through live provider sync when API credentials are configured.
        </p>
      )}
    </div>
  );
}
