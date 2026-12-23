import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMoney(value: number | string, currency = "USD") {
  const amount = Number(value) || 0;
  const locale = currency === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 2,
  }).format(amount);
}

export function daysUntil(date: string, today: string) {
  if (!date || !today) return NaN;
  const target = new Date(`${date}T00:00:00`);
  const reference = new Date(`${today}T00:00:00`);
  return Math.ceil((target.getTime() - reference.getTime()) / 86400000);
}

export function formatDate(date: string, format = "MMM d, yyyy") {
  if (!date) return "—";
  const value = new Date(`${date}T00:00:00`);
  if (Number.isNaN(value.getTime())) return "—";
  if (format === "MM/dd/yyyy") return new Intl.DateTimeFormat("en-US", { month: "2-digit", day: "2-digit", year: "numeric" }).format(value);
  if (format === "dd/MM/yyyy") return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }).format(value);
  if (format === "yyyy-MM-dd") return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(value);
}