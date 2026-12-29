import { Calendar } from "lucide-react";
import {
  Bar,
  BarChart,
  LabelList,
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

export function SpendingChart({
  data,
  currency = "USD",
}: {
  data: SpendingDatum[];
  currency?: string;
}) {
  const currencySymbol = currency === "INR" ? "₹" : "$";
  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader className="pb-0">
        <div className="flex items-center justify-between">
          <CardTitle>Spending overview</CardTitle>
          <span className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            <Calendar className="size-3.5" />
            Normalized in {currency} ({currencySymbol})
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
              margin={{ top: 28, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid vertical={false} stroke="#eef2f6" />
              <XAxis
                dataKey="category"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--text-muted)", fontSize: 11 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                tickFormatter={(value: number) => formatMoney(value, currency)}
                domain={[0, (dataMax: number) => Math.ceil(dataMax * 1.25)]}
              />
              <Tooltip
                cursor={{ fill: "#f8fafc" }}
                formatter={(value) => [
                  formatMoney(Number(value), currency),
                  "Monthly",
                ]}
                contentStyle={{
                  borderRadius: 8,
                  backgroundColor: "var(--card)",
                  border: "1px solid var(--card-border)",
                  color: "var(--text-primary)",
                  fontSize: 12,
                }}
              />
              <Bar
                dataKey="amount"
                fill="#2563EB"
                radius={[6, 6, 0, 0]}
                maxBarSize={34}
              >
                <LabelList
                  dataKey="amount"
                  position="top"
                  offset={8}
                  formatter={(value) =>
                    Number(value) > 0
                      ? formatMoney(Number(value), currency)
                      : ""
                  }
                  fill="var(--text-secondary)"
                  fontSize={12}
                  fontWeight={600}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
