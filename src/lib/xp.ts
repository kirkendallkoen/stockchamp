// XP rules (server awards these; shown in the app so players know how to earn).
export const XP_RULES = [
  { label: 'Stock trade', xp: 10 },
  { label: 'League trade', xp: 10 },
  { label: 'Buy an option', xp: 15 },
  { label: 'Join a league', xp: 25 },
  { label: 'Sell for a profit', xp: '1 per $1 (max 1,000)' },
  { label: 'Achievement: Easy / Medium / Hard / Legendary', xp: '25 / 50 / 100 / 250' },
];

// Must match public.achievement_xp() in the database.
const TIERS: Record<string, string[]> = {
  Easy: ['first_trade','first_buy','first_sell','first_option','bull_call','bear_put','watcher','say_cheese','name_tag','gold_bug','in_profit','cash_is_king','diversified'],
  Hard: ['power_trader','portfolio_master','sector_master','high_roller','whale','double_up','five_k_club','options_10','tickers_20'],
  Legendary: ['trading_legend','mega_whale','ten_k_titan','millionaire_mindset','stock_mogul','wall_street_wolf','profit_1000'],
};
const TIER_XP = { Easy: 25, Medium: 50, Hard: 100, Legendary: 250 } as const;

export function achievementDifficulty(id: string) {
  const label = (Object.keys(TIERS).find((t) => TIERS[t].includes(id)) ?? 'Medium') as keyof typeof TIER_XP;
  return { label, xp: TIER_XP[label] };
}

// Each level needs 100 XP more than the last: L1→2 = 100, L2→3 = 200, ...
export function levelFromXp(xp: number) {
  let level = 1;
  let remaining = Math.max(0, Math.floor(xp));
  while (remaining >= level * 100) {
    remaining -= level * 100;
    level += 1;
  }
  const needed = level * 100;
  return { level, current: remaining, needed, progress: remaining / needed };
}

// Seasons are calendar months (UTC); weekly competitions run Monday–Sunday (UTC).
export function seasonName(date = new Date()) {
  return date.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function weekEnds(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7; // Mon=1..Sun=7
  d.setUTCDate(d.getUTCDate() + (8 - day));
  return d; // next Monday 00:00 UTC
}

export function seasonEnds(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
}
