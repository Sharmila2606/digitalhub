export const billingCycles = ["Weekly", "Monthly", "Yearly"] as const;
export type BillingCycle = (typeof billingCycles)[number];

export function normalizeBillingCycle(value: unknown): BillingCycle {
  const cycle = String(value ?? "").trim().toLowerCase();
  if (cycle === "weekly") return "Weekly";
  if (cycle === "yearly" || cycle === "annual") return "Yearly";
  return "Monthly";
}

export function monthlyBurn(amount: number | string, cycle: unknown) {
  const value = Number(amount) || 0;
  switch (normalizeBillingCycle(cycle)) {
    case "Weekly":
      return value * 4.33;
    case "Yearly":
      return value / 12;
    default:
      return value;
  }
}

export function formatBillingAmount(amount: number | string, currency: string) {
  const value = Number(amount) || 0;
  const wholeRupees = currency === "INR" && Number.isInteger(value);
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: wholeRupees ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatCycleCost(
  amount: number | string,
  currency: string,
  cycle: unknown,
) {
  const suffix =
    normalizeBillingCycle(cycle) === "Weekly"
      ? "wk"
      : normalizeBillingCycle(cycle) === "Yearly"
        ? "yr"
        : "mo";
  return `${formatBillingAmount(amount, currency)} / ${suffix}`;
}

export function nextRenewalDate(date: string, cycle: unknown) {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day));
  const normalizedCycle = normalizeBillingCycle(cycle);
  if (normalizedCycle === "Weekly") {
    next.setUTCDate(next.getUTCDate() + 7);
  } else if (normalizedCycle === "Yearly") {
    next.setUTCFullYear(next.getUTCFullYear() + 1);
  } else {
    const originalDay = next.getUTCDate();
    next.setUTCDate(1);
    next.setUTCMonth(next.getUTCMonth() + 1);
    const lastDay = new Date(
      Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0),
    ).getUTCDate();
    next.setUTCDate(Math.min(originalDay, lastDay));
  }
  return next.toISOString().slice(0, 10);
}
