import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface Profile {
  id: string;
  user_id: string;
  username: string | null;
  avatar_url: string | null;
  cash_balance: number;
  created_at: string;
  updated_at: string;
}

export function useProfile() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async (): Promise<Profile | null> => {
      if (!user) return null;

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      // If a user somehow has no profile row yet, don't hard-crash the app.
      // (The backend trigger should create it on signup, but this keeps UI resilient.)
      // PostgREST uses PGRST116 for "JSON object requested, multiple (or no) rows returned".
      if (error) {
        const code = (error as unknown as { code?: string }).code;
        if (code === 'PGRST116') return null;
        throw error;
      }
      return data;
    },
    enabled: !!user,
    staleTime: 5000,
    refetchInterval: 15000,
  });
}

export function useUpdateCashBalance() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (newBalance: number) => {
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('profiles')
        .update({ cash_balance: newBalance })
        .eq('user_id', user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', user?.id] });
    },
  });
}
