import { describe, it, expect } from 'vitest';
import { levelFromXp, weekEnds, seasonEnds } from '@/lib/xp';

describe('levels', () => {
  it('starts at level 1', () => expect(levelFromXp(0).level).toBe(1));
  it('reaches level 2 at 100 XP', () => expect(levelFromXp(100).level).toBe(2));
  it('reaches level 3 at 300 XP', () => expect(levelFromXp(300).level).toBe(3));
  it('is still level 2 at 299 XP', () => expect(levelFromXp(299)).toMatchObject({ level: 2, current: 199, needed: 200 }));
});

describe('periods', () => {
  it('weekly competition ends the next Monday', () => {
    expect(weekEnds(new Date('2026-11-06T22:00:00Z')).toISOString()).toBe('2026-11-09T00:00:00.000Z');
  });
  it('season lasts one month', () => {
    expect(seasonEnds(new Date('2026-11-06T22:00:00Z')).toISOString()).toBe('2026-12-01T00:00:00.000Z');
  });
});
