// Option pricing done on the server so players can't pick their own prices.
export const PERIODS: Record<string, { days: number; timeFactor: number }> = {
  "1d": { days: 1, timeFactor: 0.5 },
  "3d": { days: 3, timeFactor: 0.8 },
  "1w": { days: 7, timeFactor: 1 },
  "2w": { days: 14, timeFactor: 1.3 },
  "1m": { days: 30, timeFactor: 1.8 },
};

export function optionQuote(price: number, changePercent: number, type: "CALL" | "PUT", strikeOffset: number, period: string) {
  const p = PERIODS[period] ?? PERIODS["1w"];
  const offset = Math.max(-20, Math.min(20, strikeOffset));
  const strike = price * (1 + offset / 100);
  const vol = Math.abs(changePercent) + 2;
  const intrinsic = type === "CALL" ? Math.max(0, price - strike) : Math.max(0, strike - price);
  const premium = Math.max(0.5, intrinsic + price * (vol / 100) * p.timeFactor * 0.3);
  return { strike, premium, expires: new Date(Date.now() + p.days * 86400000) };
}

export function optionValue(
  o: { option_type: string; strike_price: number; quantity: number; premium: number; expiration_date: string },
  price: number,
  includeTime: boolean,
  now = Date.now(),
) {
  const strike = Number(o.strike_price);
  const intrinsic = (o.option_type === "CALL" ? Math.max(0, price - strike) : Math.max(0, strike - price)) * o.quantity * 100;
  if (!includeTime) return intrinsic;
  const remaining = Math.max(0, new Date(o.expiration_date).getTime() - now);
  const timeValue = (remaining / (7 * 86400000)) * Number(o.premium) * 0.3;
  return intrinsic + timeValue * o.quantity * 100;
}
