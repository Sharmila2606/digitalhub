import { Plus } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import type { EntityKind } from "@/types";

export type QuickAction = { label: string; kind: EntityKind };

export function QuickActions({
  actions,
  onSelect,
}: {
  actions: QuickAction[];
  onSelect: (kind: EntityKind) => void;
}) {
  return (
    <Card className="shadow-none">
      <CardHeader className="pb-3">
        <CardTitle>Quick actions</CardTitle>
        <p className="text-xs text-slate-500">Add a record to your workspace</p>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-2 pt-0">
        {actions.map(({ label, kind }) => (
          <Button
            key={kind}
            variant="outline"
            className="h-auto justify-start py-3 text-xs"
            onClick={() => onSelect(kind)}
          >
            <span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-blue-700">
              <Plus className="size-4" />
            </span>
            {label}
          </Button>
        ))}
      </CardContent>
    </Card>
  );
}
