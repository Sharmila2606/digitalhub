export type FxCurrency = "USD" | "INR";

export function convertCurrency(
  amount: number,
  fromCurrency: FxCurrency,
  toCurrency: FxCurrency,
  usdToInr: number,
) {
  if (!Number.isFinite(amount)) return 0;
  if (fromCurrency === toCurrency) return amount;
  const rate = Number.isFinite(usdToInr) && usdToInr > 0 ? usdToInr : 85;
  return fromCurrency === "USD" ? amount * rate : amount / rate;
}
