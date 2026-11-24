import { describe, expect, it } from 'vitest';
import { accountValue, optionPositionValue } from '@/lib/accountValue';
import { tradeActivity } from '@/lib/tradeActivity';

const now = Date.parse('2026-11-24T19:00:00Z');
const option = { id: 'one', ticker: 'AAPL', option_type: 'CALL', strike_price: 120, quantity: 1, premium: 2,
  expiration_date: '2026-12-01T19:00:00Z', status: 'ACTIVE', purchase_price: 200, sold_price: null,
  created_at: '2026-11-24T19:00:00Z', updated_at: '2026-11-24T19:00:00Z', entry_price: 100 };

describe('account values include active options without double-counting cash', () => {
  it('includes the same active-option selling value as the server, not just intrinsic value', () => {
    expect(optionPositionValue(option, 100, now)).toBe(200);
    const value = accountValue(400, [{ ticker: 'AAPL', quantity: 2, average_cost: 90 }], [option], { AAPL: 100 }, now);
    expect(value.stocks).toBe(200);
    expect(value.options).toBe(200);
    expect(value.total).toBe(800);
    expect(value.cash).toBe(400);
  });
  it.each(['SOLD', 'EXERCISED', 'EXPIRED'])('does not count %s options again', status => {
    expect(accountValue(400, [], [{ ...option, status }], {}, now).total).toBe(400);
  });
  it('does not count an expired option still marked active', () => {
    expect(accountValue(400, [], [{ ...option, expiration_date: '2026-11-23T19:00:00Z' }], {}, now).total).toBe(400);
  });
  it('does not present missing live prices as a zero option value or a complete account total', () => {
    expect(optionPositionValue(option, undefined, now)).toBeNull();
    expect(accountValue(400, [], [option], {}, now).total).toBeNull();
  });
});

describe('option activity explains cash changes without altering records', () => {
  it('reconciles a $1,000 starting balance with two purchases and one sale', () => {
    const first = { ...option, id: 'first', purchase_price: 419.99, status: 'SOLD', sold_price: 251.99 };
    const second = { ...option, id: 'second', purchase_price: 419.99 };
    const events = tradeActivity([], [first, second]);
    expect(events).toHaveLength(3);
    expect(Math.round((1000 + events.reduce((cash, e) => cash + (e.transaction_type === 'BUY' ? -e.total_amount : e.total_amount), 0)) * 100) / 100).toBe(412.01);
    expect(first.sold_price).toBe(251.99);
    expect(first.status).toBe('SOLD');
  });
});