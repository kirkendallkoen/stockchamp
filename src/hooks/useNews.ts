import { useInfiniteQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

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
  return useInfiniteQuery({
    queryKey: ['news', category, symbol],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }): Promise<NewsPage> => {
      const { data, error } = await supabase.functions.invoke('stock-api', {
        body: { action: 'news', category, symbol: symbol || undefined, pageToken: pageParam },
      });
      if (error) throw new Error('Could not load news right now');
      return data as NewsPage;
    },
    getNextPageParam: (last) => last.nextPageToken ?? undefined,
    staleTime: 2 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });
}
