import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export function useFollows() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['follows', user?.id], enabled: !!user,
    queryFn: async () => {
      if (!user) return { following: [], followers: [] };
      const { data, error } = await supabase.from('player_follows').select('*');
      if (error) throw error;
      const ids = [...new Set((data ?? []).map(f => f.follower_id === user.id ? f.following_id : f.follower_id))];
      const profiles = ids.length ? await supabase.from('profiles').select('user_id, username, avatar_url').in('user_id', ids) : { data: [], error: null };
      if (profiles.error) throw profiles.error;
      return {
        following: (profiles.data ?? []).filter(p => data?.some(f => f.follower_id === user.id && f.following_id === p.user_id)),
        followers: (profiles.data ?? []).filter(p => data?.some(f => f.following_id === user.id && f.follower_id === p.user_id)),
      };
    },
  });
}

export function useFollowAction() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, following }: { id: string; following: boolean }) => {
      if (!user) throw new Error('Please sign in');
      const result = following
        ? await supabase.from('player_follows').delete().eq('follower_id', user.id).eq('following_id', id)
        : await supabase.from('player_follows').insert({ follower_id: user.id, following_id: id });
      if (result.error) throw result.error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['follows'] }),
  });
}

export function useInbox() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['message-inbox', user?.id], enabled: !!user, refetchInterval: 5000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_message_inbox');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useConversation(otherId?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['direct-messages', user?.id, otherId], enabled: !!user && !!otherId, refetchInterval: 5000,
    queryFn: async () => {
      if (!user || !otherId) return [];
      const { data, error } = await supabase.from('direct_messages').select('*')
        .or(`and(sender_id.eq.${user.id},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${user.id})`)
        .order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []).reverse();
    },
  });
}

export function useUnreadMessages() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['message-unread', user?.id], enabled: !!user, refetchInterval: 5000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_unread_messages');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useMessageSafety(otherId?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['message-safety', user?.id, otherId], enabled: !!user && !!otherId, refetchInterval: 5000,
    queryFn: async () => {
      if (!user || !otherId) return { blocked: false, canSend: false };
      const [blocks, allowed] = await Promise.all([
        supabase.from('player_blocks').select('blocked_id').eq('blocker_id', user.id).eq('blocked_id', otherId),
        supabase.rpc('can_direct_message', { _other: otherId }),
      ]);
      if (blocks.error) throw blocks.error;
      if (allowed.error) throw allowed.error;
      return { blocked: !!blocks.data?.length, canSend: allowed.data === true };
    },
  });
}