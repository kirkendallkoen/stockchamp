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
        body: { action: 'quote', symbol: ticker },
      });

      if (error) {
        console.error('Stock API error:', error);
        throw new Error('Failed to fetch stock quote');
      }

      return data;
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

      const { data, error } = await supabase.functions.invoke('stock-api', {
        body: { action: 'batch', symbol: tickers.join(',') },
      });

      if (error) {
        console.error('Stock API batch error:', error);
        throw new Error('Failed to fetch stock quotes');
      }

      return data || { quotes: [] };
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

      const { data, error } = await supabase.functions.invoke('stock-api', {
        body: { action: 'search', symbol: query },
      });

      if (error) {
        console.error('Stock API search error:', error);
        throw new Error('Failed to search stocks');
      }

      return data || { results: [] };
    },
    enabled: query.length >= 2,
    staleTime: 60000, // Cache search results for 1 minute
  });
}
