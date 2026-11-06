import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  getAllStocks,
  getLastQuoteUpdate,
  setLiveQuotes,
  type LiveQuote,
} from '@/data/stocks';

export type { LiveQuote };

export type HistoryRange = '1D' | '1W' | '1M' | '3M' | '1Y';

export interface HistoryPoint {
  date: string;
  price: number;
  open: number;
  high: number;
  low: number;
  volume: number;
}

interface SearchResult {
  ticker: string;
  name: string;
}

// Every ticker the app can trade. One Alpaca call prices all of them.
const ALL_TICKERS = getAllStocks().map(s => s.ticker);

async function invokeStockApi<T>(body: unknown): Promise<T> {
  const { data, error } = await supabase.functions.invoke('stock-api', { body });
  if (error) throw error;
  return data as T;
}

export function useStockQuote(ticker: string | undefined) {
  return useQuery({
    queryKey: ['stock-quote', ticker],
    queryFn: async (): Promise<LiveQuote | null> => {
      if (!ticker) return null;

      try {
        const quote = await invokeStockApi<LiveQuote>({ action: 'quote', symbol: ticker });
        setLiveQuotes([quote]);
        return quote;
      } catch (error) {
        console.error('Stock API error:', error);
        throw new Error('Failed to fetch stock quote');
      }
    },
    enabled: !!ticker,
    staleTime: 30000,
    refetchInterval: 60000,
  });
}

export function useBatchStockQuotes(tickers: string[]) {
  return useQuery({
    queryKey: ['stock-quotes-batch', tickers.join(',')],
    queryFn: async (): Promise<{ quotes: LiveQuote[] }> => {
      if (tickers.length === 0) return { quotes: [] };

      try {
        const data = await invokeStockApi<{ quotes: LiveQuote[] }>({
          action: 'batch',
          symbol: tickers.join(','),
        });
        const quotes = data?.quotes ?? [];
        setLiveQuotes(quotes);
        return { quotes };
      } catch (error) {
        console.error('Stock API batch error:', error);
        throw new Error('Failed to fetch stock quotes');
      }
    },
    enabled: tickers.length > 0,
    staleTime: 30000,
    refetchInterval: 60000,
  });
}

// Live prices for the whole catalog. Pages either use `prices` directly or
// read stocksData, which this hook keeps up to date.
export function useLivePrices(options: { interval?: number; enabled?: boolean } = {}) {
  const { interval = 60000, enabled = true } = options;

  const query = useQuery({
    queryKey: ['live-prices', ALL_TICKERS.join(',')],
    queryFn: async (): Promise<{ quotes: LiveQuote[]; fetchedAt: Date }> => {
      const data = await invokeStockApi<{ quotes: LiveQuote[] }>({
        action: 'batch',
        symbol: ALL_TICKERS.join(','),
      });
      const quotes = data?.quotes ?? [];
      setLiveQuotes(quotes);
      return { quotes, fetchedAt: new Date() };
    },
    enabled: enabled && ALL_TICKERS.length > 0,
    staleTime: 30000,
    refetchInterval: interval,
    refetchIntervalInBackground: false,
  });

  const prices: Record<string, number> = {};
  (query.data?.quotes ?? []).forEach(quote => {
    prices[quote.ticker] = quote.price;
  });

  return {
    prices,
    quotes: query.data?.quotes ?? [],
    lastUpdate: query.data?.fetchedAt ?? getLastQuoteUpdate() ?? new Date(),
    refreshPrices: () => {
      void query.refetch();
    },
    isLoading: query.isLoading,
    isError: query.isError,
  };
}

export function useStockHistory(ticker: string | undefined, range: HistoryRange = '1M') {
  return useQuery({
    queryKey: ['stock-history', ticker, range],
    queryFn: async (): Promise<{ bars: HistoryPoint[] }> => {
      if (!ticker) return { bars: [] };

      try {
        const data = await invokeStockApi<{ bars: HistoryPoint[] }>({
          action: 'history',
          symbol: ticker,
          range,
        });
        return { bars: data?.bars ?? [] };
      } catch (error) {
        console.error('Stock history error:', error);
        throw new Error('Failed to fetch price history');
      }
    },
    enabled: !!ticker,
    staleTime: 60000,
    refetchInterval: 300000,
  });
}

// Search the tradable catalog itself - it is the only universe users can buy.
export function useStockSearch(query: string) {
  return useQuery({
    queryKey: ['stock-search', query],
    queryFn: async (): Promise<{ results: SearchResult[] }> => {
      const q = query.trim().toLowerCase();
      if (q.length < 2) return { results: [] };

      const results = getAllStocks()
        .filter(
          stock =>
            stock.ticker.toLowerCase().includes(q) || stock.name.toLowerCase().includes(q),
        )
        .slice(0, 10)
        .map(stock => ({ ticker: stock.ticker, name: stock.name }));

      return { results };
    },
    enabled: query.trim().length >= 2,
    staleTime: 60000,
  });
}
