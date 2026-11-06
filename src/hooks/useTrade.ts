import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type TradeRequest =
  | { action: 'stock'; ticker: string; company: string; qty: number; side: 'BUY' | 'SELL' }
  | { action: 'league'; leagueId: string; ticker: string; company: string; qty: number; side: 'BUY' | 'SELL' }
  | { action: 'option_buy'; ticker: string; company: string; type: 'CALL' | 'PUT'; strikeOffset: number; period: string; qty: number }
  | { action: 'option_sell' | 'option_exercise'; id: string };

/** Every virtual trade is priced and saved by the server. */
export function useTrade() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (req: TradeRequest) => {
      const { data, error } = await supabase.functions.invoke('trade', { body: req });
      if (error) {
        let msg = 'Trade failed';
        try { msg = (await (error as { context?: Response }).context?.json())?.error ?? msg; } catch { /* keep default */ }
        throw new Error(msg);
      }
      return data as { cash: number; price?: number; premium?: number; value?: number };
    },
    onSuccess: () => {
      for (const k of ['profile', 'holdings', 'transactions', 'options', 'league', 'leagues', 'my-xp', 'xp-rankings']) qc.invalidateQueries({ queryKey: [k] });
    },
  });
}
