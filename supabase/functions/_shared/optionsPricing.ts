// Pure pricing shared by trade execution, account displays, and the coach.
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
  o: { option_type: string; strike_price: number; quantity: number; premium: number; expiration_date: string; created_at?: string; entry_price?: number | null },
  price: number,
  includeTime: boolean,
  now = Date.now(),
) {
  const strike = Number(o.strike_price);
  const intrinsicPerShare = o.option_type === "CALL" ? Math.max(0, price - strike) : Math.max(0, strike - price);
  const intrinsic = intrinsicPerShare * o.quantity * 100;
  if (!includeTime) return intrinsic;
  const expires = Date.parse(o.expiration_date);
  const remaining = Math.max(0, expires - now);
  const created = Date.parse(o.created_at ?? '');
  const duration = Number.isFinite(created) ? Math.max(1000, expires - created) : Math.max(1000, remaining);
  const remainingFraction = Math.min(1, remaining / duration);
  const entryPrice = Number(o.entry_price);
  // Legacy positions have no entry price; preserve their premium baseline
  // conservatively rather than inventing a historical underlying quote.
  const entryIntrinsic = entryPrice > 0
    ? o.option_type === "CALL" ? Math.max(0, entryPrice - strike) : Math.max(0, strike - entryPrice)
    : Math.min(Number(o.premium), intrinsicPerShare);
  const initialTimeValue = Math.max(0, Number(o.premium) - entryIntrinsic);
  return intrinsic + initialTimeValue * remainingFraction * o.quantity * 100;
}