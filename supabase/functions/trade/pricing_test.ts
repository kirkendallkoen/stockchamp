import { optionQuote, optionValue } from './pricing.ts';

function equal(actual: number, expected: number) {
  if (Math.abs(actual - expected) > 0.000001) throw new Error(`Expected ${expected}, received ${actual}`);
}
for (const type of ['CALL', 'PUT'] as const) {
  for (const period of ['1d', '1w', '2w', '1m']) {
    Deno.test(`${type} ${period}: unchanged price does not cause an immediate resale loss or gain`, () => {
      const now = Date.now();
      const q = optionQuote(200, 3, type, 0, period);
      const o = { option_type: type, strike_price: q.strike, premium: q.premium, quantity: 1,
        expiration_date: q.expires.toISOString(), created_at: new Date(now).toISOString(), entry_price: 200 };
      equal(optionValue(o, 200, true, now), q.premium * 100);
    });
  }
}
Deno.test('remaining time decays over the actual contract duration', () => {
  const start = Date.parse('2026-11-24T19:00:00Z');
  const o = { option_type: 'CALL', strike_price: 200, premium: 3, quantity: 1, entry_price: 200,
    created_at: new Date(start).toISOString(), expiration_date: new Date(start + 14 * 86400000).toISOString() };
  equal(optionValue(o, 200, true, start + 7 * 86400000), 150);
  equal(optionValue(o, 210, false, start + 7 * 86400000), 1000);
  equal(optionValue(o, 200, true, start + 14 * 86400000), 0);
});
Deno.test('intrinsic value present at purchase is not counted twice', () => {
  const start = Date.parse('2026-11-24T19:00:00Z');
  const o = { option_type: 'CALL', strike_price: 190, premium: 13, quantity: 1, entry_price: 200,
    created_at: new Date(start).toISOString(), expiration_date: new Date(start + 7 * 86400000).toISOString() };
  equal(optionValue(o, 200, true, start), 1300);
});