CREATE TABLE public.player_blocks (
 blocker_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
 blocked_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(blocker_id, blocked_id), CHECK(blocker_id <> blocked_id)
);
GRANT SELECT, INSERT, DELETE ON public.player_blocks TO authenticated;
GRANT ALL ON public.player_blocks TO service_role;
ALTER TABLE public.player_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own blocks" ON public.player_blocks FOR SELECT TO authenticated USING(auth.uid() = blocker_id);
CREATE POLICY "Create own blocks" ON public.player_blocks FOR INSERT TO authenticated WITH CHECK(auth.uid() = blocker_id);
CREATE POLICY "Remove own blocks" ON public.player_blocks FOR DELETE TO authenticated USING(auth.uid() = blocker_id);
CREATE FUNCTION public.can_direct_message(_other uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT auth.uid() IS NOT NULL AND auth.uid() <> _other AND NOT EXISTS(SELECT 1 FROM public.player_blocks WHERE (blocker_id = auth.uid() AND blocked_id = _other) OR (blocker_id = _other AND blocked_id = auth.uid()));
$$;
REVOKE ALL ON FUNCTION public.can_direct_message(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_direct_message(uuid) TO authenticated, service_role;
ALTER POLICY "Players send as themselves" ON public.direct_messages WITH CHECK(auth.uid() = sender_id AND public.can_direct_message(recipient_id));
ALTER POLICY "Players follow as themselves" ON public.player_follows WITH CHECK(auth.uid() = follower_id AND public.can_direct_message(following_id));

CREATE TABLE public.player_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 reporter_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
 reported_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
 reason text NOT NULL,
 details text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(reporter_id <> reported_id),
 CHECK(reason IN ('Harassment','Spam','Scam or impersonation','Other')),
 CHECK(char_length(details) <= 2000)
);
GRANT SELECT, INSERT ON public.player_reports TO authenticated;
GRANT ALL ON public.player_reports TO service_role;
ALTER TABLE public.player_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Submit own reports" ON public.player_reports FOR INSERT TO authenticated WITH CHECK(auth.uid() = reporter_id);
CREATE POLICY "Read own reports" ON public.player_reports FOR SELECT TO authenticated USING(auth.uid() = reporter_id);

ALTER TABLE public.direct_messages ADD COLUMN read_at timestamptz;
CREATE FUNCTION public.mark_conversation_read(_other uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
 UPDATE public.direct_messages SET read_at = now() WHERE recipient_id = auth.uid() AND sender_id = _other AND read_at IS NULL;
$$;
REVOKE ALL ON FUNCTION public.mark_conversation_read(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_conversation_read(uuid) TO authenticated, service_role;
CREATE FUNCTION public.my_unread_messages() RETURNS TABLE(other_id uuid, unread bigint) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 SELECT sender_id, count(*) FROM public.direct_messages WHERE recipient_id = auth.uid() AND read_at IS NULL GROUP BY sender_id;
$$;
REVOKE ALL ON FUNCTION public.my_unread_messages() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_unread_messages() TO authenticated, service_role;