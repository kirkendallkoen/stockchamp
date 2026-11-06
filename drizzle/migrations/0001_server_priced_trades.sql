-- Clients can no longer write cash, holdings, trades or options directly.
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
REVOKE INSERT, UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (username, avatar_url, updated_at) ON public.profiles TO authenticated;
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own holdings" ON public.holdings;
DROP POLICY IF EXISTS "Users can update their own holdings" ON public.holdings;
DROP POLICY IF EXISTS "Users can delete their own holdings" ON public.holdings;
REVOKE INSERT, UPDATE, DELETE ON public.holdings FROM anon, authenticated;
DROP POLICY IF EXISTS "Users can insert their own transactions" ON public.transactions;
REVOKE INSERT, UPDATE, DELETE ON public.transactions FROM anon, authenticated;
DROP POLICY IF EXISTS "Users can insert their own options" ON public.options;
DROP POLICY IF EXISTS "Users can update their own options" ON public.options;
DROP POLICY IF EXISTS "Users can delete their own options" ON public.options;
REVOKE INSERT, UPDATE, DELETE ON public.options FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.league_trade(uuid, text, text, integer, text, numeric) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.srv_stock_trade(_user uuid, _ticker text, _company text, _qty integer, _side text, _price numeric)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.profiles; h public.holdings; total numeric;
BEGIN
  IF _qty IS NULL OR _qty < 1 OR _qty > 100000 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
  IF _price IS NULL OR _price <= 0 THEN RAISE EXCEPTION 'Invalid price'; END IF;
  SELECT * INTO p FROM public.profiles WHERE user_id = _user FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION 'No profile'; END IF;
  total := round(_price * _qty, 2);
  SELECT * INTO h FROM public.holdings WHERE user_id = _user AND ticker = upper(_ticker) FOR UPDATE;
  IF upper(_side) = 'BUY' THEN
    IF p.cash_balance < total THEN RAISE EXCEPTION 'Insufficient funds'; END IF;
    UPDATE public.profiles SET cash_balance = cash_balance - total WHERE id = p.id;
    IF h.id IS NULL THEN
      INSERT INTO public.holdings (user_id, ticker, company_name, quantity, average_cost) VALUES (_user, upper(_ticker), _company, _qty, _price);
    ELSE
      UPDATE public.holdings SET average_cost = (average_cost * quantity + total) / (quantity + _qty), quantity = quantity + _qty, updated_at = now() WHERE id = h.id;
    END IF;
  ELSIF upper(_side) = 'SELL' THEN
    IF h.id IS NULL OR h.quantity < _qty THEN RAISE EXCEPTION 'Not enough shares'; END IF;
    UPDATE public.profiles SET cash_balance = cash_balance + total WHERE id = p.id;
    IF h.quantity = _qty THEN DELETE FROM public.holdings WHERE id = h.id;
    ELSE UPDATE public.holdings SET quantity = quantity - _qty, updated_at = now() WHERE id = h.id; END IF;
  ELSE RAISE EXCEPTION 'Invalid side'; END IF;
  INSERT INTO public.transactions (user_id, ticker, company_name, transaction_type, quantity, price_per_share, total_amount)
  VALUES (_user, upper(_ticker), _company, upper(_side), _qty, _price, total);
  RETURN (SELECT cash_balance FROM public.profiles WHERE id = p.id);
END $$;

CREATE OR REPLACE FUNCTION public.srv_league_trade(_user uuid, _league_id uuid, _ticker text, _company text, _qty integer, _side text, _price numeric)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.league_members; h public.league_holdings; total numeric;
BEGIN
  IF _qty IS NULL OR _qty < 1 OR _qty > 100000 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
  IF _price IS NULL OR _price <= 0 THEN RAISE EXCEPTION 'Invalid price'; END IF;
  SELECT * INTO m FROM public.league_members WHERE league_id = _league_id AND user_id = _user FOR UPDATE;
  IF m.id IS NULL THEN RAISE EXCEPTION 'Not in this league'; END IF;
  total := round(_price * _qty, 2);
  SELECT * INTO h FROM public.league_holdings WHERE league_id = _league_id AND user_id = _user AND ticker = upper(_ticker) FOR UPDATE;
  IF upper(_side) = 'BUY' THEN
    IF m.cash_balance < total THEN RAISE EXCEPTION 'Not enough league cash'; END IF;
    UPDATE public.league_members SET cash_balance = cash_balance - total WHERE id = m.id;
    IF h.id IS NULL THEN
      INSERT INTO public.league_holdings (league_id, user_id, ticker, company_name, quantity, average_cost) VALUES (_league_id, _user, upper(_ticker), _company, _qty, _price);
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
  VALUES (_league_id, _user, upper(_ticker), upper(_side), _qty, _price, total);
  RETURN (SELECT cash_balance FROM public.league_members WHERE id = m.id);
END $$;

CREATE OR REPLACE FUNCTION public.srv_option_buy(_user uuid, _ticker text, _company text, _type text, _strike numeric, _premium numeric, _qty integer, _expires timestamptz)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.profiles; total numeric;
BEGIN
  IF _qty IS NULL OR _qty < 1 OR _qty > 1000 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
  IF _type NOT IN ('CALL','PUT') OR _premium <= 0 OR _strike <= 0 THEN RAISE EXCEPTION 'Invalid option'; END IF;
  SELECT * INTO p FROM public.profiles WHERE user_id = _user FOR UPDATE;
  total := round(_premium * _qty * 100, 2);
  IF p.id IS NULL OR p.cash_balance < total THEN RAISE EXCEPTION 'Insufficient funds'; END IF;
  UPDATE public.profiles SET cash_balance = cash_balance - total WHERE id = p.id;
  INSERT INTO public.options (user_id, ticker, company_name, option_type, strike_price, premium, quantity, expiration_date, status, purchase_price)
  VALUES (_user, upper(_ticker), _company, _type, _strike, _premium, _qty, _expires, 'ACTIVE', total);
  RETURN (SELECT cash_balance FROM public.profiles WHERE id = p.id);
END $$;

CREATE OR REPLACE FUNCTION public.srv_option_close(_user uuid, _id uuid, _status text, _value numeric)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.options;
BEGIN
  IF _status NOT IN ('SOLD','EXERCISED') OR _value IS NULL OR _value < 0 THEN RAISE EXCEPTION 'Invalid close'; END IF;
  SELECT * INTO o FROM public.options WHERE id = _id AND user_id = _user FOR UPDATE;
  IF o.id IS NULL OR o.status <> 'ACTIVE' THEN RAISE EXCEPTION 'Option not active'; END IF;
  IF o.expiration_date < now() THEN RAISE EXCEPTION 'Option expired'; END IF;
  UPDATE public.options SET status = _status, sold_price = round(_value, 2), updated_at = now() WHERE id = o.id;
  UPDATE public.profiles SET cash_balance = cash_balance + round(_value, 2) WHERE user_id = _user;
  RETURN (SELECT cash_balance FROM public.profiles WHERE user_id = _user);
END $$;

REVOKE EXECUTE ON FUNCTION public.srv_stock_trade(uuid, text, text, integer, text, numeric) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.srv_league_trade(uuid, uuid, text, text, integer, text, numeric) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.srv_option_buy(uuid, text, text, text, numeric, numeric, integer, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.srv_option_close(uuid, uuid, text, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.srv_stock_trade(uuid, text, text, integer, text, numeric) TO service_role;
GRANT EXECUTE ON FUNCTION public.srv_league_trade(uuid, uuid, text, text, integer, text, numeric) TO service_role;
GRANT EXECUTE ON FUNCTION public.srv_option_buy(uuid, text, text, text, numeric, numeric, integer, timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.srv_option_close(uuid, uuid, text, numeric) TO service_role;