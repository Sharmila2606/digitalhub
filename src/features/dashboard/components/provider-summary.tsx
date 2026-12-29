import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";

export type ProviderCount = { provider: string; count: number };

function providerBadgeTone(provider: string) {
  const name = provider.toLowerCase().trim();
  if (name.includes("godaddy") || name.includes("cloudflare"))
    return "bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300";
  if (["hostinger", "vercel", "aws"].some((item) => name.includes(item)))
    return "bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300";
  if (["zoho", "google"].some((item) => name.includes(item)))
    return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300";
  return "bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300";
}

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
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-semibold ${providerBadgeTone(provider)}`}
              >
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
