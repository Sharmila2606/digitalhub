import { Activity } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import { formatMoney } from "@/lib/utils";

export type SpendingDatum = { category: string; amount: number };

export function SpendingChart({ data }: { data: SpendingDatum[] }) {
  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader className="pb-0">
        <div className="flex items-center justify-between">
          <CardTitle>Spending overview</CardTitle>
          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            <Activity className="size-3.5" />
            Monthly
          </span>
        </div>
        <p className="text-xs text-slate-500">
          Estimated recurring costs by category
        </p>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
            >
              <CartesianGrid vertical={false} stroke="#eef2f6" />
              <XAxis
                dataKey="category"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#64748b", fontSize: 10 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#94a3b8", fontSize: 10 }}
                tickFormatter={(value: number) => `$${value}`}
              />
              <Tooltip
                cursor={{ fill: "#f8fafc" }}
                formatter={(value) => [formatMoney(Number(value)), "Monthly"]}
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                }}
              />
              <Bar
                dataKey="amount"
                fill="#2563EB"
                radius={[4, 4, 0, 0]}
                maxBarSize={34}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-[10px] text-slate-400">
          USD totals only. Other currencies are not converted; API spend is
          estimated.
        </p>
      </CardContent>
    </Card>
  );
}
