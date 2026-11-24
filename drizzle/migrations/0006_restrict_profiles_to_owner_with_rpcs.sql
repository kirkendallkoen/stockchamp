DROP POLICY IF EXISTS "Signed-in players can view profiles" ON public.profiles;

CREATE OR REPLACE FUNCTION public.get_player_profiles(_user_ids uuid[] DEFAULT NULL, _search text DEFAULT NULL)
RETURNS TABLE(user_id uuid, username text, avatar_url text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.user_id, p.username, p.avatar_url
  FROM public.profiles p
  WHERE auth.uid() IS NOT NULL
    AND (_user_ids IS NULL OR p.user_id = ANY(_user_ids))
    AND (_search IS NULL OR p.username ILIKE '%' || _search || '%')
  LIMIT 50;
$$;

CREATE OR REPLACE FUNCTION public.get_leaderboard_profiles()
RETURNS TABLE(id uuid, user_id uuid, username text, avatar_url text, cash_balance numeric, created_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.user_id, p.username, p.avatar_url, p.cash_balance, p.created_at
  FROM public.profiles p
  WHERE auth.uid() IS NOT NULL;
$$;

GRANT EXECUTE ON FUNCTION public.get_player_profiles(uuid[], text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_leaderboard_profiles() TO authenticated;