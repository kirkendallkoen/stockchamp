import { describe, it, expect } from 'vitest';
import { isMarketOpen } from '@/lib/marketHours';

describe('isMarketOpen', () => {
  it('is closed Friday Nov 6 2026 at 5:12pm Eastern', () => {
    expect(isMarketOpen(new Date('2026-11-06T22:12:00Z'))).toBe(false);
  });
  it('is open on a weekday at 10am Eastern', () => {
    expect(isMarketOpen(new Date('2026-11-06T15:00:00Z'))).toBe(true);
  });
  it('is closed at 9:29am Eastern', () => {
    expect(isMarketOpen(new Date('2026-11-06T14:29:00Z'))).toBe(false);
  });
  it('is closed on weekends', () => {
    expect(isMarketOpen(new Date('2026-11-07T16:00:00Z'))).toBe(false);
  });
  it('is closed on Thanksgiving', () => {
    expect(isMarketOpen(new Date('2026-11-26T16:00:00Z'))).toBe(false);
  });
});
