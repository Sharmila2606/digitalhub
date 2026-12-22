import { BrandLogo } from "@/components/brand-logo";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-y-auto bg-[#F8FAFC] p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: "radial-gradient(#94a3b8 0.8px, transparent 0.8px)",
          backgroundSize: "22px 22px",
          maskImage:
            "radial-gradient(ellipse at center, black, transparent 78%)",
        }}
      />
      <section className="relative w-full max-w-[440px] rounded-2xl border border-slate-200/80 bg-white p-8 shadow-[0_24px_70px_-35px_rgba(15,23,42,0.22),0_8px_24px_-12px_rgba(15,23,42,0.16)] ring-4 ring-slate-100/70 sm:p-10">
        <BrandLogo className="mb-8 justify-center" />
        {children}
      </section>
    </main>
  );
}
