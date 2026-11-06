-- XP ledger: only written by server-side functions/triggers
CREATE TABLE public.xp_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount integer NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX xp_events_user_time ON public.xp_events (user_id, created_at);
GRANT SELECT ON public.xp_events TO authenticated;
GRANT ALL ON public.xp_events TO service_role;
ALTER TABLE public.xp_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own xp" ON public.xp_events FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Leagues
CREATE TABLE public.leagues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 40),
  description text,
  invite_code text NOT NULL UNIQUE DEFAULT upper(substr(md5(random()::text), 1, 6)),
  owner_id uuid,
  is_public boolean NOT NULL DEFAULT false,
  starting_cash numeric NOT NULL DEFAULT 1000,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.league_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id uuid NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  cash_balance numeric NOT NULL DEFAULT 1000,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (league_id, user_id)
);
CREATE TABLE public.league_holdings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id uuid NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  ticker text NOT NULL,
  company_name text NOT NULL,
  quantity integer NOT NULL,
  average_cost numeric NOT NULL,
  UNIQUE (league_id, user_id, ticker)
);
CREATE TABLE public.league_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id uuid NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  ticker text NOT NULL,
  transaction_type text NOT NULL,
  quantity integer NOT NULL,
  price_per_share numeric NOT NULL,
  total_amount numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.is_league_member(_league_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.league_members WHERE league_id = _league_id AND user_id = _user_id)
$$;

GRANT SELECT ON public.leagues, public.league_members, public.league_holdings, public.league_transactions TO authenticated;
GRANT ALL ON public.leagues, public.league_members, public.league_holdings, public.league_transactions TO service_role;
ALTER TABLE public.leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "See public or joined leagues" ON public.leagues FOR SELECT TO authenticated
  USING (is_public OR public.is_league_member(id, auth.uid()));
CREATE POLICY "Members see league members" ON public.league_members FOR SELECT TO authenticated
  USING (public.is_league_member(league_id, auth.uid()));
CREATE POLICY "Members see league holdings" ON public.league_holdings FOR SELECT TO authenticated
  USING (public.is_league_member(league_id, auth.uid()));
CREATE POLICY "Members see league trades" ON public.league_transactions FOR SELECT TO authenticated
  USING (public.is_league_member(league_id, auth.uid()));

-- Friends
CREATE TABLE public.friendships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL,
  addressee_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (requester_id <> addressee_id)
);
CREATE UNIQUE INDEX friendships_pair ON public.friendships (LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.friendships TO authenticated;
GRANT ALL ON public.friendships TO service_role;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "See own friendships" ON public.friendships FOR SELECT TO authenticated
  USING (auth.uid() IN (requester_id, addressee_id));
CREATE POLICY "Send friend requests" ON public.friendships FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = requester_id AND status = 'pending');
CREATE POLICY "Accept requests sent to me" ON public.friendships FOR UPDATE TO authenticated
  USING (auth.uid() = addressee_id) WITH CHECK (auth.uid() = addressee_id AND status = 'accepted');
CREATE POLICY "Remove own friendships" ON public.friendships FOR DELETE TO authenticated
  USING (auth.uid() IN (requester_id, addressee_id));

-- Trophies (awarded by claim_trophies)
CREATE TABLE public.trophies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('weekly', 'season')),
  period_start date NOT NULL,
  place integer NOT NULL CHECK (place BETWEEN 1 AND 3),
  xp integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kind, period_start, place),
  UNIQUE (kind, period_start, user_id)
);
GRANT SELECT ON public.trophies TO authenticated;
GRANT ALL ON public.trophies TO service_role;
ALTER TABLE public.trophies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Trophies are public to players" ON public.trophies FOR SELECT TO authenticated USING (true);

-- One unlock per achievement so XP can't be farmed
CREATE UNIQUE INDEX IF NOT EXISTS achievements_user_type ON public.achievements (user_id, achievement_type);

-- XP awarding
CREATE OR REPLACE FUNCTION public.xp_on_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE amt integer; why text;
BEGIN
  IF TG_TABLE_NAME = 'transactions' THEN amt := 10; why := 'trade';
  ELSIF TG_TABLE_NAME = 'league_transactions' THEN amt := 10; why := 'league_trade';
  ELSIF TG_TABLE_NAME = 'options' THEN amt := 15; why := 'option';
  ELSIF TG_TABLE_NAME = 'achievements' THEN amt := 50; why := 'achievement';
  ELSIF TG_TABLE_NAME = 'league_members' THEN amt := 25; why := 'joined_league';
  ELSE RETURN NEW; END IF;
  INSERT INTO public.xp_events (user_id, amount, reason) VALUES (NEW.user_id, amt, why);
  RETURN NEW;
END $$;
CREATE TRIGGER xp_transactions AFTER INSERT ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.xp_on_insert();
CREATE TRIGGER xp_league_transactions AFTER INSERT ON public.league_transactions FOR EACH ROW EXECUTE FUNCTION public.xp_on_insert();
CREATE TRIGGER xp_options AFTER INSERT ON public.options FOR EACH ROW EXECUTE FUNCTION public.xp_on_insert();
CREATE TRIGGER xp_achievements AFTER INSERT ON public.achievements FOR EACH ROW EXECUTE FUNCTION public.xp_on_insert();
CREATE TRIGGER xp_league_join AFTER INSERT ON public.league_members FOR EACH ROW EXECUTE FUNCTION public.xp_on_insert();

-- League actions
CREATE OR REPLACE FUNCTION public.create_league(_name text, _description text, _is_public boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE lid uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  INSERT INTO public.leagues (name, description, owner_id, is_public)
  VALUES (trim(_name), nullif(trim(_description), ''), auth.uid(), coalesce(_is_public, false)) RETURNING id INTO lid;
  INSERT INTO public.league_members (league_id, user_id) VALUES (lid, auth.uid());
  RETURN lid;
END $$;

CREATE OR REPLACE FUNCTION public.join_league(_league_id uuid, _code text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l public.leagues;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF _code IS NOT NULL AND _code <> '' THEN
    SELECT * INTO l FROM public.leagues WHERE invite_code = upper(trim(_code));
  ELSE
    SELECT * INTO l FROM public.leagues WHERE id = _league_id AND is_public;
  END IF;
  IF l.id IS NULL THEN RAISE EXCEPTION 'League not found'; END IF;
  INSERT INTO public.league_members (league_id, user_id, cash_balance)
  VALUES (l.id, auth.uid(), l.starting_cash) ON CONFLICT (league_id, user_id) DO NOTHING;
  RETURN l.id;
END $$;

CREATE OR REPLACE FUNCTION public.leave_league(_league_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.league_holdings WHERE league_id = _league_id AND user_id = auth.uid();
  DELETE FROM public.league_members WHERE league_id = _league_id AND user_id = auth.uid();
END $$;

CREATE OR REPLACE FUNCTION public.get_league_by_code(_code text)
RETURNS TABLE (id uuid, name text, description text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id, name, description FROM public.leagues WHERE invite_code = upper(trim(_code))
$$;

CREATE OR REPLACE FUNCTION public.league_trade(_league_id uuid, _ticker text, _company text, _qty integer, _side text, _price numeric)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.league_members; h public.league_holdings; total numeric;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF _qty IS NULL OR _qty < 1 OR _qty > 100000 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
  IF _price IS NULL OR _price <= 0 THEN RAISE EXCEPTION 'Invalid price'; END IF;
  SELECT * INTO m FROM public.league_members WHERE league_id = _league_id AND user_id = auth.uid() FOR UPDATE;
  IF m.id IS NULL THEN RAISE EXCEPTION 'Not in this league'; END IF;
  total := round(_price * _qty, 2);
  SELECT * INTO h FROM public.league_holdings WHERE league_id = _league_id AND user_id = auth.uid() AND ticker = upper(_ticker) FOR UPDATE;
  IF upper(_side) = 'BUY' THEN
    IF m.cash_balance < total THEN RAISE EXCEPTION 'Not enough league cash'; END IF;
    UPDATE public.league_members SET cash_balance = cash_balance - total WHERE id = m.id;
    IF h.id IS NULL THEN
      INSERT INTO public.league_holdings (league_id, user_id, ticker, company_name, quantity, average_cost)
      VALUES (_league_id, auth.uid(), upper(_ticker), _company, _qty, _price);
    ELSE
      UPDATE public.league_holdings SET average_cost = (average_cost * quantity + total) / (quantity + _qty), quantity = quantity + _qty WHERE id = h.id;
    END IF;
  ELSIF upper(_side) = 'SELL' THEN
    IF h.id IS NULL OR h.quantity < _qty THEN RAISE EXCEPTION 'Not enough shares'; END IF;
    UPDATE public.league_members SET cash_balance = cash_balance + total WHERE id = m.id;
    IF h.quantity = _qty THEN DELETE FROM public.league_holdings WHERE id = h.id;
    ELSE UPDATE public.league_holdings SET quantity = quantity - _qty WHERE id = h.id; END IF;
  ELSE RAISE EXCEPTION 'Invalid side'; END IF;
  INSERT INTO public.league_transactions (league_id, user_id, ticker, transaction_type, quantity, price_per_share, total_amount)
  VALUES (_league_id, auth.uid(), upper(_ticker), upper(_side), _qty, _price, total);
  RETURN (SELECT cash_balance FROM public.league_members WHERE id = m.id);
END $$;

-- Rankings: weekly (Mon-Sun, UTC) and season (calendar month, UTC) by XP
CREATE OR REPLACE FUNCTION public.xp_rankings(_period text, _friends_only boolean)
RETURNS TABLE (user_id uuid, username text, avatar_url text, xp bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH bounds AS (
    SELECT CASE _period WHEN 'week' THEN date_trunc('week', now() AT TIME ZONE 'utc')
                        WHEN 'season' THEN date_trunc('month', now() AT TIME ZONE 'utc')
                        ELSE '-infinity'::timestamp END AT TIME ZONE 'utc' AS since
  ), circle AS (
    SELECT auth.uid() AS uid
    UNION SELECT CASE WHEN requester_id = auth.uid() THEN addressee_id ELSE requester_id END
      FROM public.friendships WHERE status = 'accepted' AND auth.uid() IN (requester_id, addressee_id)
  )
  SELECT p.user_id, p.username, p.avatar_url, coalesce(sum(x.amount), 0)::bigint AS xp
  FROM public.profiles p
  LEFT JOIN public.xp_events x ON x.user_id = p.user_id AND x.created_at >= (SELECT since FROM bounds)
  WHERE auth.uid() IS NOT NULL AND (NOT _friends_only OR p.user_id IN (SELECT uid FROM circle))
  GROUP BY p.user_id, p.username, p.avatar_url
  ORDER BY xp DESC, p.username
  LIMIT 100
$$;

-- Award top-3 trophies for finished weeks and seasons (idempotent)
CREATE OR REPLACE FUNCTION public.claim_trophies()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE k text; p timestamp; nxt timestamp;
BEGIN
  FOREACH k IN ARRAY ARRAY['weekly', 'season'] LOOP
    FOR i IN 1..8 LOOP
      IF k = 'weekly' THEN
        p := date_trunc('week', now() AT TIME ZONE 'utc') - make_interval(weeks => i); nxt := p + interval '1 week';
      ELSE
        p := date_trunc('month', now() AT TIME ZONE 'utc') - make_interval(months => i); nxt := p + interval '1 month';
      END IF;
      INSERT INTO public.trophies (user_id, kind, period_start, place, xp)
      SELECT user_id, k, p::date, rn, total FROM (
        SELECT user_id, sum(amount)::int AS total, row_number() OVER (ORDER BY sum(amount) DESC, min(created_at)) AS rn
        FROM public.xp_events
        WHERE created_at >= p AT TIME ZONE 'utc' AND created_at < nxt AT TIME ZONE 'utc'
        GROUP BY user_id
      ) r WHERE rn <= 3
      ON CONFLICT DO NOTHING;
    END LOOP;
  END LOOP;
END $$;

REVOKE EXECUTE ON FUNCTION public.xp_on_insert() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.create_league(text, text, boolean), public.join_league(uuid, text), public.leave_league(uuid),
  public.get_league_by_code(text), public.league_trade(uuid, text, text, integer, text, numeric),
  public.xp_rankings(text, boolean), public.claim_trophies(), public.is_league_member(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_league(text, text, boolean), public.join_league(uuid, text), public.leave_league(uuid),
  public.get_league_by_code(text), public.league_trade(uuid, text, text, integer, text, numeric),
  public.xp_rankings(text, boolean), public.claim_trophies(), public.is_league_member(uuid, uuid) TO authenticated;

-- Starter public leagues
INSERT INTO public.leagues (name, description, is_public) VALUES
  ('Rookie League', 'Open to everyone. Learn the ropes with a fresh $1,000.', true),
  ('Tech Titans', 'For players who love tech stocks.', true),
  ('Gold & Metals', 'Trade gold, silver, platinum and miners.', true),
  ('Blue Chip Club', 'Steady big-name companies only, on your honor.', true);