interface StockTrade {
  id: string; ticker: string; quantity: number; transaction_type: string;
  price_per_share: number; total_amount: number; created_at: string;
}
interface OptionTrade {
  id: string; ticker: string; quantity: number; option_type: string; premium: number;
  purchase_price: number; sold_price: number | null; status: string; created_at: string; updated_at: string;
}
export interface TradeActivity extends StockTrade { unit: 'shares' | 'contracts'; option_type?: string }

/** Merge existing records for display only, never create or change transactions. */
export function tradeActivity(stocks: StockTrade[], options: OptionTrade[]): TradeActivity[] {
  const activity: TradeActivity[] = stocks.map(s => ({ ...s, id: `stock-${s.id}`, unit: 'shares' }));
  for (const o of options) {
    const base = { ticker: o.ticker, quantity: o.quantity, price_per_share: Number(o.premium), unit: 'contracts' as const, option_type: o.option_type };
    activity.push({ ...base, id: `option-buy-${o.id}`, transaction_type: 'BUY', total_amount: Number(o.purchase_price), created_at: o.created_at });
    if ((o.status === 'SOLD' || o.status === 'EXERCISED') && o.sold_price !== null) {
      activity.push({ ...base, id: `option-close-${o.id}`, transaction_type: o.status === 'SOLD' ? 'SELL' : 'EXERCISED', total_amount: Number(o.sold_price), created_at: o.updated_at });
    }
  }
  return activity.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}