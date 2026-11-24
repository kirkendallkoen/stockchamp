import { optionValue } from '../../supabase/functions/trade/pricing';

interface StockPosition { ticker: string; quantity: number; average_cost: number }
export interface OptionPosition {
  ticker: string; option_type: string; strike_price: number; quantity: number;
  premium: number; expiration_date: string; status: string; purchase_price: number;
  created_at?: string; entry_price?: number | null;
}
export const roundMoney = (value: number) => Math.round(value * 100) / 100;

/** An estimate of the same proceeds the server uses to sell an active option. */
export function optionPositionValue(option: OptionPosition, price: number | undefined, now = Date.now()): number | null {
  if (option.status !== 'ACTIVE' || Date.parse(option.expiration_date) <= now) return 0;
  if (!price || !Number.isFinite(price)) return null;
  return roundMoney(optionValue(option, price, true, now));
}

export function accountValue(cash: number, holdings: StockPosition[], options: OptionPosition[], prices: Record<string, number>, now = Date.now()) {
  let complete = Number.isFinite(cash);
  const stocks = holdings.reduce((total, h) => {
    const price = prices[h.ticker];
    if (!price || !Number.isFinite(price)) complete = false;
    return total + (price || Number(h.average_cost)) * h.quantity;
  }, 0);
  const optionsValue = options.reduce((total, o) => {
    const value = optionPositionValue(o, prices[o.ticker], now);
    if (value === null) complete = false;
    return total + (value ?? 0);
  }, 0);
  const cost = holdings.reduce((total, h) => total + Number(h.average_cost) * h.quantity, 0)
    + options.filter(o => o.status === 'ACTIVE' && Date.parse(o.expiration_date) > now).reduce((total, o) => total + Number(o.purchase_price), 0);
  return { cash, stocks: roundMoney(stocks), options: roundMoney(optionsValue), cost: roundMoney(cost),
    investments: complete ? roundMoney(stocks + optionsValue) : null,
    total: complete ? roundMoney(cash + stocks + optionsValue) : null, complete };
}