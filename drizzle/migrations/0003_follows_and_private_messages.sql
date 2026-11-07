CREATE TABLE public.player_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (follower_id, following_id),
  CONSTRAINT no_self_follow CHECK (follower_id <> following_id)
);
GRANT SELECT, INSERT, DELETE ON public.player_follows TO authenticated;
GRANT ALL ON public.player_follows TO service_role;
ALTER TABLE public.player_follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players see their own connections" ON public.player_follows FOR SELECT TO authenticated USING (auth.uid() = follower_id OR auth.uid() = following_id);
CREATE POLICY "Players follow as themselves" ON public.player_follows FOR INSERT TO authenticated WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Players unfollow as themselves" ON public.player_follows FOR DELETE TO authenticated USING (auth.uid() = follower_id);
CREATE INDEX player_follows_following_idx ON public.player_follows(following_id);

CREATE TABLE public.direct_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT no_self_message CHECK (sender_id <> recipient_id),
  CONSTRAINT message_body_length CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000)
);
GRANT SELECT, INSERT, DELETE ON public.direct_messages TO authenticated;
GRANT ALL ON public.direct_messages TO service_role;
ALTER TABLE public.direct_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only participants read private messages" ON public.direct_messages FOR SELECT TO authenticated USING (auth.uid() = sender_id OR auth.uid() = recipient_id);
CREATE POLICY "Players send as themselves" ON public.direct_messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "Players delete their own messages" ON public.direct_messages FOR DELETE TO authenticated USING (auth.uid() = sender_id);
CREATE INDEX direct_messages_sender_time_idx ON public.direct_messages(sender_id, created_at DESC);
CREATE INDEX direct_messages_recipient_time_idx ON public.direct_messages(recipient_id, created_at DESC);

CREATE FUNCTION public.my_message_inbox()
RETURNS TABLE (other_id uuid, username text, avatar_url text, body text, created_at timestamptz, sender_id uuid)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
  WITH latest AS (
    SELECT DISTINCT ON (CASE WHEN m.sender_id = auth.uid() THEN m.recipient_id ELSE m.sender_id END)
      CASE WHEN m.sender_id = auth.uid() THEN m.recipient_id ELSE m.sender_id END AS other_id,
      m.body, m.created_at, m.sender_id
    FROM public.direct_messages m
    WHERE m.sender_id = auth.uid() OR m.recipient_id = auth.uid()
    ORDER BY CASE WHEN m.sender_id = auth.uid() THEN m.recipient_id ELSE m.sender_id END, m.created_at DESC, m.id DESC
  )
  SELECT l.other_id, p.username, p.avatar_url, l.body, l.created_at, l.sender_id
  FROM latest l JOIN public.profiles p ON p.user_id = l.other_id
  ORDER BY l.created_at DESC;
$$;
REVOKE ALL ON FUNCTION public.my_message_inbox() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_message_inbox() TO authenticated, service_role;