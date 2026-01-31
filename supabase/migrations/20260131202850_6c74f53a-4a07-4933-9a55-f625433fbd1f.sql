-- Fix the view to use security invoker instead of security definer
DROP VIEW IF EXISTS public.leaderboard_profiles;

CREATE VIEW public.leaderboard_profiles
WITH (security_invoker = on) AS
SELECT 
  id,
  user_id,
  username,
  avatar_url,
  cash_balance,
  created_at
FROM public.profiles;