CREATE TABLE public.league_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id uuid NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX league_messages_league_created ON public.league_messages (league_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.league_messages TO authenticated;
GRANT ALL ON public.league_messages TO service_role;
ALTER TABLE public.league_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read league chat" ON public.league_messages FOR SELECT TO authenticated
  USING (public.is_league_member(league_id, auth.uid()));
CREATE POLICY "Members post in league chat" ON public.league_messages FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.is_league_member(league_id, auth.uid()));
CREATE POLICY "Delete own messages" ON public.league_messages FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
ALTER PUBLICATION supabase_realtime ADD TABLE public.league_messages;