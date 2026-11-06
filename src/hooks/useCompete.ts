import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Ranking { user_id: string; username: string | null; avatar_url: string | null; xp: number }

export function useMyXp() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['my-xp', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('xp_events').select('amount, created_at').eq('user_id', user!.id);
      if (error) throw error;
      return (data ?? []).reduce((n, e) => n + e.amount, 0);
    },
  });
}

export function useXpRankings(period: 'week' | 'season', friendsOnly: boolean) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['xp-rankings', period, friendsOnly, user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Ranking[]> => {
      const { data, error } = await supabase.rpc('xp_rankings', { _period: period, _friends_only: friendsOnly });
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, xp: Number(r.xp) }));
    },
  });
}

export function useTrophies() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['trophies', user?.id],
    enabled: !!user,
    queryFn: async () => {
      await supabase.rpc('claim_trophies'); // awards any finished weeks/seasons
      const { data, error } = await supabase.from('trophies').select('*').eq('user_id', user!.id).order('period_start', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

// ---------- Friends ----------
export interface FriendRow { id: string; other_id: string; name: string; avatar_url: string | null; status: string; incoming: boolean }

export function useFriends() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['friends', user?.id],
    enabled: !!user,
    queryFn: async (): Promise<FriendRow[]> => {
      const { data, error } = await supabase.from('friendships').select('*');
      if (error) throw error;
      const ids = (data ?? []).map((f) => (f.requester_id === user!.id ? f.addressee_id : f.requester_id));
      const { data: profiles } = ids.length
        ? await supabase.from('profiles').select('user_id, username, avatar_url').in('user_id', ids)
        : { data: [] };
      return (data ?? []).map((f) => {
        const other = f.requester_id === user!.id ? f.addressee_id : f.requester_id;
        const p = profiles?.find((x) => x.user_id === other);
        return { id: f.id, other_id: other, name: p?.username || 'Trader', avatar_url: p?.avatar_url ?? null, status: f.status, incoming: f.addressee_id === user!.id };
      });
    },
  });
}

export function useSearchPlayers(term: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['player-search', term],
    enabled: !!user && term.trim().length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('user_id, username, avatar_url')
        .ilike('username', `%${term.trim().replace(/[%_]/g, '')}%`).neq('user_id', user!.id).limit(10);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useFriendActions() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const done = () => { qc.invalidateQueries({ queryKey: ['friends'] }); qc.invalidateQueries({ queryKey: ['xp-rankings'] }); };
  return {
    add: useMutation({
      mutationFn: async (otherId: string) => {
        const { error } = await supabase.from('friendships').insert({ requester_id: user!.id, addressee_id: otherId });
        if (error) throw error;
      }, onSuccess: done,
    }),
    accept: useMutation({
      mutationFn: async (id: string) => {
        const { error } = await supabase.from('friendships').update({ status: 'accepted' }).eq('id', id);
        if (error) throw error;
      }, onSuccess: done,
    }),
    remove: useMutation({
      mutationFn: async (id: string) => {
        const { error } = await supabase.from('friendships').delete().eq('id', id);
        if (error) throw error;
      }, onSuccess: done,
    }),
  };
}

// ---------- Leagues ----------
export function useLeagues() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['leagues', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [{ data: leagues, error }, { data: mine }] = await Promise.all([
        supabase.from('leagues').select('*').order('created_at'),
        supabase.from('league_members').select('league_id, cash_balance').eq('user_id', user!.id),
      ]);
      if (error) throw error;
      const { data: counts } = await supabase.from('league_members').select('league_id');
      return (leagues ?? []).map((l) => ({
        ...l,
        joined: !!mine?.some((m) => m.league_id === l.id),
        members: counts?.filter((c) => c.league_id === l.id).length ?? 0,
      }));
    },
  });
}

export function useLeague(leagueId: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['league', leagueId, user?.id],
    enabled: !!user && !!leagueId,
    queryFn: async () => {
      const [l, m, h] = await Promise.all([
        supabase.from('leagues').select('*').eq('id', leagueId!).maybeSingle(),
        supabase.from('league_members').select('*').eq('league_id', leagueId!),
        supabase.from('league_holdings').select('*').eq('league_id', leagueId!),
      ]);
      if (l.error) throw l.error;
      const ids = (m.data ?? []).map((x) => x.user_id);
      const { data: profiles } = ids.length
        ? await supabase.from('profiles').select('user_id, username, avatar_url').in('user_id', ids)
        : { data: [] };
      return { league: l.data, members: m.data ?? [], holdings: h.data ?? [], profiles: profiles ?? [] };
    },
  });
}

export function useLeagueActions() {
  const qc = useQueryClient();
  const done = () => { qc.invalidateQueries({ queryKey: ['leagues'] }); qc.invalidateQueries({ queryKey: ['league'] }); qc.invalidateQueries({ queryKey: ['my-xp'] }); qc.invalidateQueries({ queryKey: ['xp-rankings'] }); };
  return {
    create: useMutation({
      mutationFn: async (v: { name: string; description: string; isPublic: boolean }) => {
        const { data, error } = await supabase.rpc('create_league', { _name: v.name, _description: v.description, _is_public: v.isPublic });
        if (error) throw error;
        return data as string;
      }, onSuccess: done,
    }),
    join: useMutation({
      mutationFn: async (v: { leagueId?: string; code?: string }) => {
        const { data, error } = await supabase.rpc('join_league', { _league_id: v.leagueId ?? null, _code: v.code ?? null } as never);
        if (error) throw error;
        return data as string;
      }, onSuccess: done,
    }),
    leave: useMutation({
      mutationFn: async (leagueId: string) => {
        const { error } = await supabase.rpc('leave_league', { _league_id: leagueId });
        if (error) throw error;
      }, onSuccess: done,
    }),
    trade: useMutation({
      mutationFn: async (v: { leagueId: string; ticker: string; company: string; qty: number; side: 'BUY' | 'SELL'; price: number }) => {
        // Price is looked up by the server; v.price is only used for the on-screen check.
        const { data, error } = await supabase.functions.invoke('trade', {
          body: { action: 'league', leagueId: v.leagueId, ticker: v.ticker, company: v.company, qty: v.qty, side: v.side },
        });
        if (error) {
          let msg = 'Trade failed';
          try { msg = (await (error as { context?: Response }).context?.json())?.error ?? msg; } catch { /* default */ }
          throw new Error(msg);
        }
        return data?.cash;
      }, onSuccess: done,
    }),
  };
}
