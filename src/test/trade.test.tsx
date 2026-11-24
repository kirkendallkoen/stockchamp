import { createElement, type ReactNode } from 'react';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi } from 'vitest';
import { useTrade, type TradeRequest } from '@/hooks/useTrade';
import { optionQuote } from '../../supabase/functions/trade/pricing';

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke } } }));

describe('trade balance recovery', () => {
  const orders: TradeRequest[] = [
    { action: 'stock', ticker: 'AAPL', company: 'Apple', qty: 1, side: 'BUY' },
    { action: 'option_buy', ticker: 'AAPL', company: 'Apple', type: 'CALL', strikeOffset: 0, period: '1w', qty: 1 },
    { action: 'league', leagueId: 'league-id', ticker: 'AAPL', company: 'Apple', qty: 1, side: 'BUY' },
  ];
  it.each(orders)('refreshes authoritative data after rejected $action purchases', async (order) => {
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    client.setQueryData(['profile'], { cash_balance: 1000 });
    client.setQueryData(['league'], { cash_balance: 1000 });
    client.setQueryData(['live-prices'], { quotes: [] });
    const errorText = order.action === 'league' ? 'Not enough league cash' : 'Insufficient funds';
    invoke.mockResolvedValueOnce({ data: null, error: { context: { json: async () => ({ error: errorText }) } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useTrade(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync(order)).rejects.toThrow('reduce the order size');
    });
    expect(client.getQueryState(['profile'])?.isInvalidated).toBe(true);
    expect(client.getQueryState(['league'])?.isInvalidated).toBe(true);
    expect(client.getQueryState(['live-prices'])?.isInvalidated).toBe(true);
    expect(client.getQueryData(['profile'])).toEqual({ cash_balance: 1000 });
    expect(invoke).toHaveBeenLastCalledWith('trade', { body: order });
    client.clear();
  });
  it('uses the server pricing formula for an option estimate, including 100 shares per contract', () => {
    const q = optionQuote(200, 3, 'CALL', 0, '1w');
    expect(q.strike).toBe(200);
    expect(q.premium).toBe(3);
    expect(q.premium * 2 * 100).toBe(600);
  });
  it('submits only one order when a second click happens before the first finishes', async () => {
    invoke.mockClear();
    const client = new QueryClient();
    let finish: (value: unknown) => void = () => {};
    invoke.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useTrade(), { wrapper });
    await act(async () => {
      const first = result.current.mutateAsync(orders[1]);
      const second = result.current.mutateAsync(orders[1]);
      await expect(second).rejects.toThrow('already processing');
      expect(invoke).toHaveBeenCalledTimes(1);
      finish({ data: { cash: 800 }, error: null });
      await expect(first).resolves.toEqual({ cash: 800 });
    });
    client.clear();
  });
});