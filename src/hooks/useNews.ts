import { useInfiniteQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { invokeStockApi, retryMarketData } from '@/lib/stockApi';

export type NewsCategory = 'market' | 'company' | 'earnings' | 'economic';

export interface NewsArticle {
  id: number;
  headline: string;
  summary: string;
  author: string;
  source: string;
  url: string;
  symbols: string[];
  createdAt: string;
  updatedAt: string;
  image: string | null;
}

interface NewsPage {
  articles: NewsArticle[];
  nextPageToken: string | null;
  fetchedAt: string;
  source: string;
}

/** Real headlines from the existing Alpaca connection (server-side, cached ~2 min). */
export function useNews(category: NewsCategory, symbol: string) {
  const { session, loading } = useAuth();
  return useInfiniteQuery({
    queryKey: ['news', category, symbol],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }): Promise<NewsPage> => {
      return invokeStockApi<NewsPage>({
        action: 'news', category, symbol: symbol || undefined, pageToken: pageParam,
      });
    },
    getNextPageParam: (last) => last.nextPageToken ?? undefined,
    enabled: !loading && !!session,
    retry: retryMarketData,
    staleTime: 2 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });
}
