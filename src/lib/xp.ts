// XP rules (server awards these; shown in the app so players know how to earn).
export const XP_RULES = [
  { label: 'Stock trade', xp: 10 },
  { label: 'League trade', xp: 10 },
  { label: 'Buy an option', xp: 15 },
  { label: 'Join a league', xp: 25 },
  { label: 'Unlock an achievement', xp: 50 },
];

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
