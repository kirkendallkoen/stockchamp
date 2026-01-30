import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface Holding {
  id: string;
  user_id: string;
  ticker: string;
  company_name: string;
  quantity: number;
  average_cost: number;
  created_at: string;
  updated_at: string;
}

export function useHoldings() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['holdings', user?.id],
    queryFn: async (): Promise<Holding[]> => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('holdings')
        .select('*')
        .eq('user_id', user.id)
        .order('ticker');

      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });
}

export function useUpsertHolding() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (holding: {
      ticker: string;
      company_name: string;
      quantity: number;
      average_cost: number;
    }) => {
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('holdings')
        .upsert({
          user_id: user.id,
          ticker: holding.ticker,
          company_name: holding.company_name,
          quantity: holding.quantity,
          average_cost: holding.average_cost,
        }, {
          onConflict: 'user_id,ticker'
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['holdings', user?.id] });
    },
  });
}

export function useDeleteHolding() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ticker: string) => {
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('holdings')
        .delete()
        .eq('user_id', user.id)
        .eq('ticker', ticker);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['holdings', user?.id] });
    },
  });
}
