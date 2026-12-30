"use client";

import { Separator, Button } from "@/components/ui/primitives";
import { pageMeta } from "@/lib/entity-config";
import { ResourceFormField } from "@/features/resources/components/ResourceFormField";
import { useResourceForm } from "@/features/resources/hooks/useResourceForm";
import type { Entity, EntityKind } from "@/types";

export function ResourceEntityForm({
  kind,
  entity,
  onClose,
  onSave,
}: {
  kind: EntityKind;
  entity?: Entity;
  onClose: () => void;
  onSave: (values: Record<string, string | boolean>) => Promise<void>;
}) {
  const form = useResourceForm({ kind, entity, onSave });
  return (
    <form onSubmit={form.submit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {form.visibleFields.map((field) => {
          const isProvider = ["provider", "apiProvider", "registrar"].includes(field.key);
          const options = isProvider ? form.providerOptionsFor(field) : form.dynamicOptions(field);
          return (
            <div key={field.key} className={field.type === "textarea" ? "sm:col-span-2" : ""}>
              <ResourceFormField
                kind={kind}
                field={field}
                value={form.values[field.key] ?? ""}
                error={form.errors[field.key]}
                options={options}
                dateFormat={form.settings.dateFormat}
                calendarOpen={form.calendarOpen === field.key}
                hasSavedMatchingCredentials={form.hasSavedMatchingCredentials}
                checkingDomain={form.checkingDomain}
                domainHealth={form.domainHealth}
                inspectionError={form.inspectionError}
                onChange={(value) => form.setFieldValue(field.key, value)}
                onCalendarOpen={(open) => form.setCalendarOpen(open ? field.key : null)}
                onInspect={() => void form.inspectDomain()}
              />
            </div>
          );
        })}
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
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={form.saving}>
            {form.saving ? "Saving..." : entity ? "Save changes" : `Save ${pageMeta[kind].singular.toLowerCase()}`}
          </Button>
        </div>
      </div>
    </form>
  );
}
