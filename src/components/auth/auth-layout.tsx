import { Command, Globe2, ShieldCheck } from "lucide-react";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-white lg:grid lg:grid-cols-[minmax(400px,0.9fr)_1.1fr]">
      <aside className="relative hidden min-h-screen flex-col overflow-hidden bg-[#0F172A] px-12 py-10 text-white lg:flex xl:px-16">
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(148,163,184,.25) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.25) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="relative flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-blue-500">
            <Command className="size-5" />
          </span>
          <span className="text-[15px] font-semibold">
            Digital<span className="text-blue-300">Hub</span>
          </span>
        </div>
        <div className="relative my-auto max-w-lg py-16">
          <p className="mb-5 text-xs font-medium uppercase tracking-[0.16em] text-blue-300">
            The digital operations desk
          </p>
          <h1 className="text-4xl font-semibold leading-[1.15] tracking-tight xl:text-[46px]">
            All Your Digital Services.{" "}
            <span className="text-blue-300">One Place.</span>
          </h1>
          <p className="mt-5 max-w-md text-sm leading-6 text-slate-400">
            A clear view of the domains, hosting, email, software, and tools
            that keep your work moving.
          </p>
          <div className="mt-12 grid max-w-md grid-cols-2 gap-3">
            <div className="rounded-md border border-slate-700 bg-slate-800/50 p-4">
              <Globe2 className="size-4 text-cyan-300" />
              <p className="mt-4 text-xl font-semibold">Renewals</p>
              <p className="mt-1 text-xs text-slate-400">
                Keep every date in view
              </p>
            </div>
            <div className="rounded-md border border-slate-700 bg-slate-800/50 p-4">
              <ShieldCheck className="size-4 text-emerald-300" />
              <p className="mt-4 text-xl font-semibold">Manual by design</p>
              <p className="mt-1 text-xs text-slate-400">
                No provider connections
              </p>
            </div>
          </div>
        </div>
        <div className="relative flex items-center justify-between border-t border-slate-700/80 pt-5 text-[11px] text-slate-500">
          <span>DigitalHub · Private workspace</span>
          <span>© 2026 DigitalHub</span>
        </div>
      </aside>
      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-14 xl:px-20">
        <div className="mb-12 flex items-center gap-2 lg:hidden">
          <span className="flex size-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Command className="size-4" />
          </span>
          <span className="text-sm font-semibold text-slate-900">
            DigitalHub
          </span>
          <span className="ml-auto rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-medium text-blue-700">
            Private workspace
          </span>
        </div>
        <div className="my-auto w-full max-w-[410px] self-center py-8">
          {children}
        </div>
        <div className="mt-10 flex items-center justify-between text-[11px] text-slate-400">
          <span>Protected by Supabase Auth · Workspace data is private</span>
        </div>
      </section>
    </main>
  );
}
