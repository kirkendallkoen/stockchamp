import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Option {
  id: string;
  user_id: string;
  ticker: string;
  company_name: string;
  option_type: 'CALL' | 'PUT';
  strike_price: number;
  premium: number;
  entry_price: number | null;
  quantity: number;
  expiration_date: string;
  status: 'ACTIVE' | 'EXERCISED' | 'EXPIRED' | 'SOLD';
  purchase_price: number;
  sold_price: number | null;
  created_at: string;
  updated_at: string;
}

export function useOptions() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['options', user?.id],
    queryFn: async (): Promise<Option[]> => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('options')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as Option[];
    },
    enabled: !!user,
    staleTime: 5000,
    refetchInterval: 15000,
  });
}

export function useBuyOption() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (option: {
      ticker: string;
      company_name: string;
      option_type: 'CALL' | 'PUT';
      strike_price: number;
      premium: number;
      quantity: number;
      expiration_date: string;
      purchase_price: number;
    }) => {
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('options')
        .insert({
          user_id: user.id,
          ...option,
          status: 'ACTIVE',
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['options', user?.id] });
    },
  });
}

export function useUpdateOption() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Option> }) => {
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('options')
        .update(updates)
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['options', user?.id] });
    },
  });
}

export function useExerciseOption() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('options')
        .update({ status: 'EXERCISED' })
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['options', user?.id] });
    },
  });
}

export function useSellOption() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, sold_price }: { id: string; sold_price: number }) => {
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('options')
        .update({ status: 'SOLD', sold_price })
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['options', user?.id] });
    },
  });
}
