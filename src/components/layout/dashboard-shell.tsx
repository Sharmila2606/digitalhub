"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Bell,
  ChevronDown,
  CircleHelp,
  Command,
  CreditCard,
  Database,
  Globe2,
  LayoutDashboard,
  Mail,
  Menu,
  Search,
  Server,
  Settings2,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace-provider";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  Avatar,
  AvatarFallback,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Sheet,
  SheetContent,
  Separator,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/primitives";
import { kindLabels } from "@/lib/entity-config";
import { daysUntil, formatDate } from "@/lib/utils";
import { useToday } from "@/lib/use-today";
import type { EntityKind } from "@/types";

const navigation = [
  {
    section: "Workspace",
    items: [{ label: "Overview", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    section: "Management",
    items: [
      {
        label: "Provider Accounts",
        href: "/dashboard/accounts",
        icon: UserRound,
      },
      { label: "Domains", href: "/dashboard/domains", icon: Globe2 },
      { label: "Hosting", href: "/dashboard/hosting", icon: Server },
      { label: "Email Accounts", href: "/dashboard/emails", icon: Mail },
    ],
  },
  {
    section: "Services",
    items: [
      {
        label: "Subscriptions",
        href: "/dashboard/subscriptions",
        icon: CreditCard,
      },
      {
        label: "API Management",
        href: "/dashboard/api-management",
        icon: Database,
      },
    ],
  },
  {
    section: "General",
    items: [
      { label: "Settings", href: "/dashboard/settings", icon: Settings2 },
    ],
  },
];

const kindHref: Record<EntityKind, string> = {
  account: "/dashboard/accounts",
  domain: "/dashboard/domains",
  hosting: "/dashboard/hosting",
  email: "/dashboard/emails",
  subscription: "/dashboard/subscriptions",
  api: "/dashboard/api-management",
};

function SidebarContent({
  onNavigate,
  collapsed = false,
  profileName,
  workspaceName,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
  profileName: string;
  workspaceName: string;
}) {
  const pathname = usePathname();
  return (
    <>
      <Link
        href="/dashboard"
        onClick={onNavigate}
        className={`flex h-[68px] items-center gap-3 px-5 ${collapsed ? "justify-center px-2" : ""}`}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500 text-white shadow-sm">
          <Command className="size-5" />
        </span>
        {!collapsed && (
          <span className="text-[15px] font-semibold tracking-tight text-white">
            Digital<span className="text-blue-300">Hub</span>
          </span>
        )}
      </Link>
      <Separator className="bg-slate-700/70" />
      <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-6">
        {navigation.map((group) => (
          <div key={group.section}>
            {!collapsed && (
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                {group.section}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map(({ label, href, icon: Icon }) => {
                const active =
                  pathname === href ||
                  (href !== "/dashboard" && pathname.startsWith(href));
                return (
                  <Tooltip key={href} delayDuration={100}>
                    <TooltipTrigger asChild>
                      <Link
                        href={href}
                        onClick={onNavigate}
                        aria-label={label}
                        className={`group flex h-9 items-center gap-3 rounded-md px-3 text-[13px] transition-colors ${active ? "bg-blue-600/20 font-medium text-white" : "text-slate-400 hover:bg-white/5 hover:text-slate-100"} ${collapsed ? "justify-center px-0" : ""}`}
                      >
                        <Icon
                          className={`size-[17px] shrink-0 ${active ? "text-blue-300" : "text-slate-500 group-hover:text-slate-300"}`}
                        />
                        {!collapsed && <span>{label}</span>}
                        {active && !collapsed && (
                          <span className="ml-auto h-4 w-0.5 rounded-full bg-blue-400" />
                        )}
                      </Link>
                    </TooltipTrigger>
                    {collapsed && (
                      <TooltipContent side="right">{label}</TooltipContent>
                    )}
                  </Tooltip>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      {!collapsed && (
        <div className="px-3 pb-4">
          <div className="rounded-md border border-slate-700 bg-slate-800/60 p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-200">
              <ShieldCheck className="size-3.5 text-emerald-400" /> Manual
              tracking
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              No provider integrations are active. Provider details are tracked
              manually.
            </p>
          </div>
        </div>
      )}
      <div
        className={`border-t border-slate-700/70 p-3 ${collapsed ? "flex justify-center" : ""}`}
      >
        {!collapsed ? (
          <div className="flex items-center gap-3 rounded-md px-2 py-2">
            <Avatar className="size-8">
              <AvatarFallback className="size-8 bg-slate-700 text-slate-100">
                {profileName
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-white">
                {profileName}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {workspaceName}
              </p>
            </div>
          </div>
        ) : (
          <Avatar className="size-8">
            <AvatarFallback className="size-8 bg-slate-700 text-slate-100">
              {profileName
                .split(" ")
                .map((part) => part[0])
                .join("")
                .slice(0, 2)}
            </AvatarFallback>
          </Avatar>
        )}
      </div>
    </>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, settings } = useWorkspace();
  const today = useToday();
  const renewalThreshold = Number(settings.warningThreshold) || 30;
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const renewalCount = [
    ...data.domain,
    ...data.hosting,
    ...data.subscription,
  ].filter(
    (item) =>
      item.renewalDate &&
      daysUntil(String(item.renewalDate), today) <= renewalThreshold &&
      daysUntil(String(item.renewalDate), today) >= 0,
  ).length;
  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    return Object.entries(data)
      .flatMap(([kind, records]) =>
        records
          .filter((record) =>
            Object.values(record).some((value) =>
              String(value).toLowerCase().includes(term),
            ),
          )
          .slice(0, 3)
          .map((record) => ({ kind: kind as EntityKind, record })),
      )
      .slice(0, 7);
  }, [data, query]);
  const pageTitle =
    navigation
      .flatMap((group) => group.items)
      .find((item) => item.href === pathname)?.label ?? "DigitalHub";
  const signOut = async () => {
    const { error } = await getSupabaseBrowserClient().auth.signOut();
    if (error) {
      toast.error("Could not sign out", { description: error.message });
      return;
    }
    router.replace("/login");
    router.refresh();
  };
  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  return (
    <TooltipProvider delayDuration={300}>
      <div
        className={`min-h-screen bg-slate-50 text-slate-900 ${settings.darkTheme ? "theme-dark" : ""}`}
      >
        <aside
          className={`fixed inset-y-0 left-0 z-30 hidden flex-col bg-[#0F172A] transition-[width] duration-200 lg:flex ${collapsed ? "w-[76px]" : "w-[248px]"}`}
        >
          <SidebarContent
            collapsed={collapsed}
            profileName={settings.displayName}
            workspaceName={settings.workspaceName}
          />
        </aside>
        <div
          className={`min-h-screen transition-[padding] duration-200 ${collapsed ? "lg:pl-[76px]" : "lg:pl-[248px]"}`}
        >
          <header className="sticky top-0 z-20 flex h-[68px] items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:px-7">
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex"
              onClick={() => setCollapsed((value) => !value)}
              aria-label="Toggle sidebar"
            >
              <Command className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="size-5" />
            </Button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">
                {pageTitle}
              </p>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                {settings.workspaceName} workspace
              </p>
            </div>
            <div className="relative hidden w-full max-w-[330px] md:block">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setQuery("");
                }}
                placeholder="Search services, domains..."
                className="h-9 border-slate-200 bg-slate-50 pl-9 pr-12 text-xs focus:bg-white"
              />
              <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-400">
                ⌘ K
              </kbd>
              {query && (
                <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-md border border-slate-200 bg-white shadow-lg">
                  {results.length ? (
                    results.map(({ kind, record }) => (
                      <button
                        key={`${kind}-${record.id}`}
                        onClick={() => {
                          router.push(kindHref[kind]);
                          setQuery("");
                        }}
                        className="flex w-full items-center justify-between px-3 py-2.5 text-left hover:bg-slate-50"
                      >
                        <span className="truncate text-xs font-medium text-slate-800">
                          {String(
                            record.name ?? record.address ?? record.project,
                          )}
                        </span>
                        <span className="ml-3 shrink-0 text-[10px] text-slate-400">
                          {kindLabels[kind]}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-4 text-xs text-slate-500">
                      No matching records
                    </div>
                  )}
                </div>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label="Notifications"
              onClick={() => setNotificationsOpen(true)}
            >
              <Bell className="size-[17px]" />
              {renewalCount > 0 && (
                <span className="absolute right-1.5 top-1.5 size-2 rounded-full border-2 border-white bg-amber-500" />
              )}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-md p-1.5 hover:bg-slate-50">
                  <Avatar className="size-8">
                    <AvatarFallback className="size-8 bg-blue-100 text-blue-800">
                      {settings.displayName
                        .split(" ")
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <ChevronDown className="hidden size-3.5 text-slate-400 sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <div className="px-2 py-1.5">
                  <p className="text-xs font-medium">{settings.displayName}</p>
                  <p className="text-[11px] text-slate-500">
                    {settings.profileEmail}
                  </p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => router.push("/dashboard/settings")}
                >
                  Profile & settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut()}>
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>
          <div className="border-b border-blue-100 bg-blue-50/80 px-5 py-2 text-center text-[11px] text-blue-800 md:px-8">
            <span className="mr-1.5 inline-block size-1.5 rounded-full bg-blue-500 align-middle" />
            Private workspace <span className="mx-1.5 text-blue-300">·</span>
            Records are scoped to your account.
          </div>
          <main className="mx-auto w-full max-w-[1480px] px-4 py-6 md:px-7 md:py-8">
            {children}
          </main>
        </div>
        <Dialog open={notificationsOpen} onOpenChange={setNotificationsOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Renewal reminders</DialogTitle>
              <DialogDescription>
                Services with a renewal date in the next {renewalThreshold}{" "}
                days.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              {[...data.domain, ...data.hosting, ...data.subscription]
                .filter(
                  (item) =>
                    item.renewalDate &&
                    daysUntil(String(item.renewalDate), today) <=
                      renewalThreshold &&
                    daysUntil(String(item.renewalDate), today) >= 0,
                )
                .slice(0, 6)
                .map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-md border border-slate-100 px-3 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium">{String(item.name)}</p>
                      <p className="text-xs text-slate-500">
                        {kindLabels[item.kind]}
                      </p>
                    </div>
                    <span className="text-xs text-amber-700">
                      {formatDate(
                        String(item.renewalDate),
                        settings.dateFormat,
                      )}
                    </span>
                  </div>
                ))}
            </div>
          </DialogContent>
        </Dialog>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent className="border-0 bg-[#0F172A] p-0 text-white">
            <div className="relative flex h-full flex-col">
              <div className="absolute right-2 top-4 z-10">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-slate-300 hover:bg-white/10 hover:text-white"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                >
                  <X className="size-4" />
                </Button>
              </div>
              <SidebarContent
                onNavigate={() => setMobileOpen(false)}
                profileName={settings.displayName}
                workspaceName={settings.workspaceName}
              />
            </div>
          </SheetContent>
        </Sheet>
        <div className="fixed bottom-4 right-4 hidden lg:block">
          <span className="sr-only">Help</span>
          <Button
            variant="outline"
            size="icon"
            className="rounded-full shadow-md"
            onClick={() =>
              toast.info("DigitalHub workspace help", {
                description:
                  "Workspace records are private to your signed-in account. Provider integrations remain manual.",
              })
            }
            aria-label="Help"
          >
            <CircleHelp className="size-4" />
          </Button>
        </div>
      </div>
    </TooltipProvider>
  );
}
