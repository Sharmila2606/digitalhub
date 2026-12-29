"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/primitives";
import { billingCycles, nextRenewalDate, normalizeBillingCycle } from "@/lib/billing";
import { useToday } from "@/lib/use-today";
import type { Entity, EntityKind } from "@/types";

type RenewableKind = Extract<EntityKind, "domain" | "hosting" | "email" | "subscription">;

export type RenewalUpdate = {
  renewalDate: string;
  renewalCost: string;
  planName: string;
  billingCycle: string;
};

export function ConfirmRenewalModal({
  entity,
  kind,
  open,
  onOpenChange,
  onConfirm,
}: {
  entity: Entity;
  kind: RenewableKind;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (values: RenewalUpdate) => Promise<void>;
}) {
  const today = useToday() || new Date().toISOString().slice(0, 10);
  const initialCycle = normalizeBillingCycle(entity.billingCycle);
  const currency = String(entity.currency ?? "USD");
  const existingDate = String(entity.renewalDate ?? "");
  const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(existingDate) && existingDate >= today
    ? existingDate
    : today;
  const [renewalDate, setRenewalDate] = useState(() =>
    nextRenewalDate(baseDate, initialCycle),
  );
  const [billingCycle, setBillingCycle] = useState(initialCycle);
  const [renewalCost, setRenewalCost] = useState(
    String(kind === "subscription" ? entity.amount ?? 0 : entity.cost ?? 0),
  );
  const [planName, setPlanName] = useState(
    String(entity.planName ?? entity.plan ?? ""),
  );
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onConfirm({ renewalDate, renewalCost, planName, billingCycle });
      onOpenChange(false);
    } catch (reason) {
      toast.error("Could not mark this service renewed", {
        description:
          reason instanceof Error ? reason.message : "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Mark Renewed</DialogTitle>
          <DialogDescription>
            Update the next renewal date, cost, plan, and billing cycle for {String(entity.name ?? entity.address)}.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          <div className="space-y-1.5">
            <Label htmlFor="renewal-date">Next renewal date</Label>
            <Input
              id="renewal-date"
              type="date"
              value={renewalDate}
              required
              onChange={(event) => setRenewalDate(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="renewal-cost">Renewal cost ({currency})</Label>
            <Input
              id="renewal-cost"
              type="number"
              min="0"
              step="0.01"
              value={renewalCost}
              required
              onChange={(event) => setRenewalCost(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="renewal-plan">Plan name</Label>
            <Input
              id="renewal-plan"
              placeholder="e.g. Plus, Pro, Business"
              value={planName}
              onChange={(event) => setPlanName(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Billing cycle</Label>
            <Select
              value={billingCycle}
              onValueChange={(value: string) => {
                const nextCycle = normalizeBillingCycle(value);
                setBillingCycle(nextCycle);
                setRenewalDate(nextRenewalDate(baseDate, nextCycle));
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {billingCycles.map((cycle) => (
                  <SelectItem key={cycle} value={cycle}>
                    {cycle}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Confirm renewal"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
