"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/primitives";
import { pageMeta } from "@/lib/entity-config";
import { ResourceEntityForm } from "@/features/resources/components/ResourceEntityForm";
import type { Entity, EntityKind } from "@/types";

export function ResourceFormModal({
  kind,
  entity,
  open,
  onOpenChange,
  onSave,
  description: descriptionOverride,
}: {
  kind: EntityKind;
  entity?: Entity;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: Record<string, string | boolean>) => Promise<void>;
  description?: string;
}) {
  const title =
    kind === "domain"
      ? entity
        ? "Edit Domain"
        : "Add Domain"
      : entity
        ? `Edit ${pageMeta[kind].singular.toLowerCase()}`
        : `Add ${pageMeta[kind].singular.toLowerCase()}`;
  const description = descriptionOverride ?? (
    kind === "domain"
      ? "Track registration, renewal, and registrar details."
      : kind === "account"
        ? "Connect Cloudflare or GoDaddy with encrypted API credentials, or keep manual tracking."
        : kind === "api"
          ? "Connect an API key for live usage sync or track monthly spend manually."
          : "This record is saved to your private workspace and does not connect to the external provider.");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <ResourceEntityForm
          key={`${kind}-${entity?.id ?? "new"}`}
          kind={kind}
          entity={entity}
          onClose={() => onOpenChange(false)}
          onSave={onSave}
        />
      </DialogContent>
    </Dialog>
  );
}
