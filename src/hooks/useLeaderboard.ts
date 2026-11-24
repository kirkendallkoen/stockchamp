import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLivePrices } from '@/hooks/useStockApi';

interface LeaderboardProfile {
  id: string;
  user_id: string;
  username: string | null;
  avatar_url: string | null;
  cash_balance: number;
  created_at: string;
}

interface LeaderboardEntry {
  rank: number;
  user_id: string;
  username: string;
  avatar_url: string | null;
  cash_balance: number;
  holdings_value: number;
  total_value: number;
  options_value: number;
  value_complete: boolean;
  created_at: string;
}

export function useLeaderboard() {
  // Live Alpaca quotes, so rankings are based on real prices
  const { prices, quotes } = useLivePrices();

  return useQuery({
    queryKey: ['leaderboard', quotes.map(q => `${q.ticker}:${q.price}`).join(',')],
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      const { data, error } = await supabase.rpc('leaderboard_account_values', { _prices: prices });
      if (error) throw error;
      const leaderboardEntries: LeaderboardEntry[] = (data ?? []).map(p => ({
        ...p, username: p.username || `Trader ${p.user_id.slice(0, 6)}`, rank: 0,
        cash_balance: Number(p.cash_balance), holdings_value: Number(p.holdings_value),
        options_value: Number(p.options_value), total_value: p.total_value === null ? null : Number(p.total_value),
      }));

      // Sort by total value descending and assign ranks
      leaderboardEntries.sort((a, b) => Number(b.value_complete) - Number(a.value_complete) || (b.total_value ?? 0) - (a.total_value ?? 0));
      leaderboardEntries.forEach((entry, index) => {
        entry.rank = entry.value_complete ? index + 1 : 0;
      });

      return leaderboardEntries;
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });
}
