import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useRef } from 'react';

export type TradeRequest =
  | { action: 'stock'; ticker: string; company: string; qty: number; side: 'BUY' | 'SELL' }
  | { action: 'league'; leagueId: string; ticker: string; company: string; qty: number; side: 'BUY' | 'SELL' }
  | { action: 'option_buy'; ticker: string; company: string; type: 'CALL' | 'PUT'; strikeOffset: number; period: string; qty: number }
  | { action: 'option_sell' | 'option_exercise'; id: string };

/** Every virtual trade is priced and saved by the server. */
export function useTrade() {
  const qc = useQueryClient();
  const inFlight = useRef(false);
  return useMutation({
    mutationFn: async (req: TradeRequest) => {
      if (inFlight.current) throw new Error('An order is already processing. Please wait.');
      inFlight.current = true;
      try {
      const { data, error } = await supabase.functions.invoke('trade', { body: req });
      if (error) {
        let msg = 'Trade failed';
        try { msg = (await (error as { context?: Response }).context?.json())?.error ?? msg; } catch { /* keep default */ }
        throw new Error(msg === 'Insufficient funds' || msg === 'Not enough league cash'
          ? `Not enough ${msg === 'Not enough league cash' ? 'league' : 'virtual'} cash at the latest price. Your balance and prices are refreshing; reduce the order size and try again.`
          : msg);
      }
      return data as { cash: number; price?: number; premium?: number; value?: number };
      } finally {
        inFlight.current = false;
      }
    },
    onSuccess: () => qc.invalidateQueries(),
    // Re-read authoritative balances and quotes after rejected orders too.
    onError: () => qc.invalidateQueries(),
  });
}
