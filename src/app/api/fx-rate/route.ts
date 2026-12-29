const FALLBACK_RATE = 85;
const RATE_URL = "https://open.er-api.com/v6/latest/USD";

export async function GET() {
  try {
    const response = await fetch(RATE_URL, { next: { revalidate: 21_600 } });
    if (!response.ok) throw new Error(`FX provider returned ${response.status}.`);
    const payload = (await response.json()) as {
      result?: string;
      rates?: { INR?: number };
      time_last_update_utc?: string;
    };
    const usdToInr = payload.rates?.INR;
    if (payload.result !== "success" || !Number.isFinite(usdToInr) || !usdToInr) {
      throw new Error("FX provider returned an invalid USD to INR rate.");
    }
    const updatedAt = payload.time_last_update_utc &&
      !Number.isNaN(Date.parse(payload.time_last_update_utc))
      ? new Date(payload.time_last_update_utc).toISOString()
      : new Date().toISOString();
    return Response.json({ usdToInr, updatedAt, isFallback: false });
  } catch {
    return Response.json({
      usdToInr: FALLBACK_RATE,
      updatedAt: new Date().toISOString(),
      isFallback: true,
    });
  }
}
