import { describe, it, expect } from 'vitest';
import { topGainers } from '@/components/dashboard/TopPerformers';
describe('topGainers', () => {
  it('ranks by highest % change and limits count', () => {
    const q = [-2, 5, 1, 9].map((c, i) => ({ ticker: 'T' + i, price: 10, change: 0, changePercent: c }));
    expect(topGainers(q, 2).map((x) => x.ticker)).toEqual(['T3', 'T1']);
  });
});
