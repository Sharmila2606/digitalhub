import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";

export type ProviderCount = { provider: string; count: number };

export function ProviderSummary({ providers }: { providers: ProviderCount[] }) {
  return (
    <Card className="shadow-none">
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
        <div>
          <CardTitle>Services by provider</CardTitle>
          <p className="mt-1 text-xs text-slate-500">
            Records grouped by service provider
          </p>
        </div>
        <Link
          href="/dashboard/accounts"
          className="text-xs font-medium text-blue-700"
        >
          Manage accounts
        </Link>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-3 pt-0 sm:grid-cols-4">
        {providers.map(({ provider, count }) => (
          <div
            key={provider}
            className="rounded-md border border-slate-100 p-3"
          >
            <div className="flex items-center justify-between">
              <span className="flex size-7 items-center justify-center rounded-md bg-slate-100 text-[10px] font-semibold text-slate-600">
                {provider.slice(0, 2).toUpperCase()}
              </span>
              <span className="text-xs text-slate-400">{count}</span>
            </div>
            <p className="mt-3 truncate text-xs font-medium text-slate-800 dark:text-slate-50">
              {provider}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-400">
              tracked services
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
