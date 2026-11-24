import type { CandlestickData, UTCTimestamp } from 'lightweight-charts';
import type { HistoryPoint } from '@/hooks/useStockApi';

/** Alpaca's `price` is the closing price of each OHLC bar. */
export function toCandlesticks(bars: HistoryPoint[]): CandlestickData<UTCTimestamp>[] {
  const points = new Map<number, CandlestickData<UTCTimestamp>>();
  for (const bar of bars) {
    const time = Math.floor(Date.parse(bar.date) / 1000);
    const values = [bar.open, bar.high, bar.low, bar.price];
    if (!Number.isFinite(time) || !values.every(v => Number.isFinite(v) && v > 0)) continue;
    if (bar.high < Math.max(bar.open, bar.price, bar.low) || bar.low > Math.min(bar.open, bar.price)) continue;
    points.set(time, { time: time as UTCTimestamp, open: bar.open, high: bar.high, low: bar.low, close: bar.price });
  }
  return [...points.values()].sort((a, b) => a.time - b.time);
}