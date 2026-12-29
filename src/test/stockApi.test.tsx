import { createElement, type ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { invokeStockApi, MarketSessionError, retryMarketData } from '@/lib/stockApi';
import { useLivePrices, useStockQuote, useBatchStockQuotes, useStockHistory } from '@/hooks/useStockApi';
import { useNews } from '@/hooks/useNews';
import { useMarketClock } from '@/components/dashboard/MarketSession';

const mocks = vi.hoisted(() => ({ invoke: vi.fn(), getSession: vi.fn(), refreshSession: vi.fn(), auth: { session: null as unknown, loading: false } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: mocks.invoke }, auth: { getSession: mocks.getSession, refreshSession: mocks.refreshSession } } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => mocks.auth }));

beforeEach(() => { vi.clearAllMocks(); mocks.auth.session = null; mocks.auth.loading = false; });

describe('authenticated market data', () => {
  it('does not send a request without a session', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
    await expect(invokeStockApi({ action: 'quote' })).rejects.toThrow(MarketSessionError);
    expect(mocks.invoke).not.toHaveBeenCalled();
    expect(retryMarketData(0, new MarketSessionError())).toBe(false);
  });
  it('refreshes a rejected session once and retries with the new token', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'old-test-token' } } });
    mocks.invoke.mockResolvedValueOnce({ error: { context: { status: 401 } } }).mockResolvedValueOnce({ data: { price: 200 }, error: null });
    mocks.refreshSession.mockResolvedValue({ data: { session: { access_token: 'new-test-token' } }, error: null });
    await expect(invokeStockApi({ action: 'quote' })).resolves.toEqual({ price: 200 });
    expect(mocks.refreshSession).toHaveBeenCalledTimes(1);
    expect(mocks.invoke).toHaveBeenLastCalledWith('stock-api', { body: { action: 'quote' }, headers: { Authorization: 'Bearer new-test-token' } });
  });
  it('stops when a session cannot be refreshed', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'old-test-token' } } });
    mocks.invoke.mockResolvedValue({ error: { context: { status: 401 } } });
    mocks.refreshSession.mockResolvedValue({ data: { session: null }, error: new Error('expired') });
    await expect(invokeStockApi({ action: 'clock' })).rejects.toThrow('Please sign in again');
    expect(mocks.invoke).toHaveBeenCalledTimes(1);
  });
  it('does not loop when the refreshed session is also rejected', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'old-test-token' } } });
    mocks.invoke.mockResolvedValue({ error: { context: { status: 401 } } });
    mocks.refreshSession.mockResolvedValue({ data: { session: { access_token: 'new-test-token' } }, error: null });
    await expect(invokeStockApi({ action: 'clock' })).rejects.toThrow(MarketSessionError);
    expect(mocks.invoke).toHaveBeenCalledTimes(2);
    expect(mocks.refreshSession).toHaveBeenCalledTimes(1);
  });
  it.each([false, true])('keeps all market queries idle without a ready session (loading: %s)', async loading => {
    mocks.auth.loading = loading;
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result, unmount } = renderHook(() => [useLivePrices(), useStockQuote('AAPL'), useBatchStockQuotes(['AAPL']), useStockHistory('AAPL'), useNews('market', ''), useMarketClock()], { wrapper });
    await waitFor(() => expect(result.current).toHaveLength(6));
    expect(mocks.getSession).not.toHaveBeenCalled();
    expect(mocks.invoke).not.toHaveBeenCalled();
    unmount(); client.clear();
  });
});