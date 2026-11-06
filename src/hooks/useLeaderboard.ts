import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { stocksData } from '@/data/stocks';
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
  created_at: string;
}

export function useLeaderboard() {
  // Live Alpaca quotes, so rankings are based on real prices
  const { quotes } = useLivePrices();

  return useQuery({
    queryKey: ['leaderboard', quotes.length > 0 ? 'live' : 'pending'],
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      // Fetch all profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, user_id, username, avatar_url, cash_balance, created_at');

      if (profilesError) throw profilesError;

      // Fetch all holdings
      const { data: allHoldings, error: holdingsError } = await supabase
        .from('holdings')
        .select('user_id, ticker, quantity');

      if (holdingsError) throw holdingsError;

      // Calculate portfolio values for each user
      const leaderboardEntries: LeaderboardEntry[] = (profiles || []).map((profile: LeaderboardProfile) => {
        const userHoldings = (allHoldings || []).filter(h => h.user_id === profile.user_id);
        
        const holdingsValue = userHoldings.reduce((total, holding) => {
          const stock = stocksData[holding.ticker];
          if (stock) {
            return total + (stock.price * holding.quantity);
          }
          return total;
        }, 0);

        const cashBalance = Number(profile.cash_balance) || 0;
        const totalValue = cashBalance + holdingsValue;

        return {
          rank: 0, // Will be set after sorting
          user_id: profile.user_id,
          username: profile.username || `Trader ${profile.user_id.slice(0, 6)}`,
          avatar_url: profile.avatar_url,
          cash_balance: cashBalance,
          holdings_value: holdingsValue,
          total_value: totalValue,
          created_at: profile.created_at,
        };
      });

      // Sort by total value descending and assign ranks
      leaderboardEntries.sort((a, b) => b.total_value - a.total_value);
      leaderboardEntries.forEach((entry, index) => {
        entry.rank = index + 1;
      });

      return leaderboardEntries;
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });
}
