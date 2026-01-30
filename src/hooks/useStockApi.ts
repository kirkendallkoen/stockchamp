import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface StockQuote {
  ticker: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  open?: number;
  previousClose?: number;
  marketCap?: string;
  sector?: string;
}

interface SearchResult {
  ticker: string;
  name: string;
}

export function useStockQuote(ticker: string | undefined) {
  return useQuery({
    queryKey: ['stock-quote', ticker],
    queryFn: async (): Promise<StockQuote | null> => {
      if (!ticker) return null;

      const { data, error } = await supabase.functions.invoke('stock-api', {
        body: null,
        headers: {},
      });

      // Use URL params via a different approach
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/stock-api?action=quote&symbol=${ticker}`,
        {
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch stock quote');
      }

      return response.json();
    },
    enabled: !!ticker,
    staleTime: 30000, // Cache for 30 seconds
    refetchInterval: 60000, // Refetch every minute
  });
}

export function useBatchStockQuotes(tickers: string[]) {
  return useQuery({
    queryKey: ['stock-quotes-batch', tickers.join(',')],
    queryFn: async (): Promise<{ quotes: StockQuote[] }> => {
      if (tickers.length === 0) return { quotes: [] };

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/stock-api?action=batch&symbol=${tickers.join(',')}`,
        {
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch stock quotes');
      }

      return response.json();
    },
    enabled: tickers.length > 0,
    staleTime: 30000,
    refetchInterval: 60000,
  });
}

export function useStockSearch(query: string) {
  return useQuery({
    queryKey: ['stock-search', query],
    queryFn: async (): Promise<{ results: SearchResult[] }> => {
      if (!query || query.length < 2) return { results: [] };

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/stock-api?action=search&symbol=${encodeURIComponent(query)}`,
        {
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to search stocks');
      }

      return response.json();
    },
    enabled: query.length >= 2,
    staleTime: 60000, // Cache search results for 1 minute
  });
}
