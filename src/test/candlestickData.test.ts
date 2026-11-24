import { describe, expect, it } from 'vitest';
import { toCandlesticks } from '@/lib/candlestickData';

const bar = { date: '2026-11-23T05:00:00Z', open: 100, high: 110, low: 95, price: 105, volume: 20 };
describe('real OHLC candlestick mapping', () => {
  it('uses the history close, open, high and low without inventing candle values', () => {
    expect(toCandlesticks([bar])).toEqual([{ time: Date.parse(bar.date) / 1000, open: 100, high: 110, low: 95, close: 105 }]);
  });
  it('sorts and deduplicates timestamps for the chart library', () => {
    const earlier = { ...bar, date: '2026-11-20T05:00:00Z' };
    expect(toCandlesticks([bar, earlier, { ...bar, price: 102 }]).map(c => c.close)).toEqual([105, 102]);
  });
  it('excludes impossible or invalid bars rather than fabricating candles', () => {
    expect(toCandlesticks([{ ...bar, high: 98 }, { ...bar, date: 'invalid' }, { ...bar, low: NaN }])).toEqual([]);
  });
});