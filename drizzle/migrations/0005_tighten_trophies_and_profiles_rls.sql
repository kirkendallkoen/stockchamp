DROP POLICY IF EXISTS "Trophies are public to players" ON public.trophies;
CREATE POLICY "Users can view their own trophies"
ON public.trophies
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can view leaderboard profiles" ON public.profiles;
CREATE POLICY "Signed-in players can view profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() IS NOT NULL);