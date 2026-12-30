import { Card, CardContent } from "@/components/ui/primitives";
import type { ResourceSummaryItem } from "@/features/resources/resource-summary-data";

export function ResourceSummary({ items }: { items: ResourceSummaryItem[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="shadow-none">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <p className="mt-2 text-[22px] font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                  {item.value}
                </p>
              </div>
              <span className={`mt-0.5 size-2 rounded-full ${item.tone === "green" ? "bg-emerald-500" : item.tone === "amber" ? "bg-amber-500" : item.tone === "red" ? "bg-red-500" : "bg-blue-500"}`} />
            </div>
            <p className="mt-1 text-[11px] text-slate-400">{item.detail}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
