import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import { formatBillingAmount } from "@/lib/billing";
import { convertCurrency, type FxCurrency } from "@/lib/fx-rates";
import type { EntityKind } from "@/types";

export type RenewalRow = {
  id: string;
  kind: EntityKind;
  name: string;
  category: string;
  providerName: string;
  renewalDate: string;
  days: number;
  amount: number;
  currency: FxCurrency;
};

export function UpcomingRenewals({
  items,
  threshold,
  dateFormat,
  targetCurrency,
  usdToInr,
}: {
  items: RenewalRow[];
  threshold: number;
  dateFormat: string;
  targetCurrency: FxCurrency;
  usdToInr: number;
}) {
  return (
    <Card className="min-w-0 overflow-hidden shadow-none">
      <CardHeader className="flex-row items-start justify-between space-y-0 pb-1">
        <div>
          <CardTitle>Upcoming renewals</CardTitle>
          <p className="mt-1 text-xs text-slate-500">
            Next 90 days across your services
          </p>
        </div>
        <Link
          href="/dashboard/domains"
          className="flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
        >
          View all <ArrowRight className="size-3.5" />
        </Link>
      </CardHeader>
      <CardContent className="px-0 pb-1 pt-3">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Service</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Provider</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Renewal date</TableHead>
              <TableHead>Days left</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length ? (
              items.map((item) => (
                <TableRow key={`${item.kind}-${item.id}`}>
                  <TableCell className="font-medium text-slate-900 dark:text-slate-50">
                    {item.name}
                  </TableCell>
                  <TableCell>{item.category}</TableCell>
                  <TableCell>{item.providerName}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatBillingAmount(item.amount, item.currency)}
                    {item.currency !== targetCurrency && (
                      <span className="ml-1 text-xs text-slate-400">
                        (≈ {formatBillingAmount(
                          convertCurrency(
                            item.amount,
                            item.currency,
                            targetCurrency,
                            usdToInr,
                          ),
                          targetCurrency,
                        )})
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    {formatDate(item.renewalDate, dateFormat)}
                  </TableCell>
                  <TableCell>
                    <span
                      className={
                        item.days <= 7
                          ? "font-medium text-red-600"
                          : item.days <= threshold
                            ? "font-medium text-amber-700"
                            : ""
                      }
                    >
                      {item.days < 0
                        ? `${Math.abs(item.days)} overdue`
                        : item.days}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      tone={
                        item.days < 0 || item.days <= 7
                          ? "danger"
                          : item.days <= threshold
                            ? "warning"
                            : "success"
                      }
                    >
                      {item.days < 0 || item.days <= 7
                        ? "Critical"
                        : item.days <= threshold
                          ? "Upcoming"
                          : "Active"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-10 text-center text-slate-500"
                >
                  No renewals in the next 90 days.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
