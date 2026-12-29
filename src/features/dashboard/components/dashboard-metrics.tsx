import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/primitives";

export type DashboardMetric = {
  label: string;
  value: string | number;
  note: string;
  badge?: string;
  caption?: string;
  icon: LucideIcon;
  tone: "blue" | "cyan" | "violet" | "green" | "amber" | "slate";
};

const toneClasses = {
  blue: "bg-blue-50 text-blue-700",
  cyan: "bg-cyan-50 text-cyan-700",
  violet: "bg-violet-50 text-violet-700",
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  slate: "bg-slate-100 text-slate-700",
};

export function DashboardMetrics({ metrics }: { metrics: DashboardMetric[] }) {
  return (
    <section className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
      {metrics.map(({ label, value, note, badge, caption, icon: Icon, tone }) => (
        <Card key={label} className="shadow-none">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span
                className={`flex size-8 items-center justify-center rounded-md ${toneClasses[tone]}`}
              >
                <Icon className="size-4" />
              </span>
              <ArrowUpRight className="size-3.5 text-slate-300" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-500">{label}</p>
            <p className="mt-1 text-[23px] font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {value}
            </p>
            {badge && (
              <span className="mt-1 inline-flex rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {badge}
              </span>
            )}
            <p className="mt-1 truncate text-xs text-slate-400">
              {caption ?? note}
            </p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
