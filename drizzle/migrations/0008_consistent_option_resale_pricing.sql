ALTER TABLE public.options ADD COLUMN IF NOT EXISTS entry_price numeric;
COMMENT ON COLUMN public.options.entry_price IS 'Underlying stock price at purchase, supplied only by the server; null on legacy options.';
CREATE OR REPLACE FUNCTION public.srv_option_buy_v2(_user uuid,_ticker text,_company text,_type text,_strike numeric,_premium numeric,_qty integer,_expires timestamptz,_entry_price numeric)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $function$
DECLARE p public.profiles; total numeric;
BEGIN
 IF _qty IS NULL OR _qty < 1 OR _qty > 1000 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
 IF _type NOT IN ('CALL','PUT') OR _premium IS NULL OR _premium <= 0 OR _strike IS NULL OR _strike <= 0 OR _entry_price IS NULL OR _entry_price <= 0 OR _expires <= now() THEN RAISE EXCEPTION 'Invalid option'; END IF;
 SELECT * INTO p FROM public.profiles WHERE user_id=_user FOR UPDATE;
 total:=round(_premium*_qty*100,2);
 IF p.id IS NULL OR p.cash_balance < total THEN RAISE EXCEPTION 'Insufficient funds'; END IF;
 UPDATE public.profiles SET cash_balance=cash_balance-total WHERE id=p.id;
 INSERT INTO public.options(user_id,ticker,company_name,option_type,strike_price,premium,quantity,expiration_date,status,purchase_price,entry_price)
 VALUES(_user,upper(_ticker),_company,_type,_strike,_premium,_qty,_expires,'ACTIVE',total,_entry_price);
 RETURN (SELECT cash_balance FROM public.profiles WHERE id=p.id);
END $function$;
REVOKE ALL ON FUNCTION public.srv_option_buy_v2(uuid,text,text,text,numeric,numeric,integer,timestamptz,numeric) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.srv_option_buy_v2(uuid,text,text,text,numeric,numeric,integer,timestamptz,numeric) TO service_role;
CREATE OR REPLACE FUNCTION public.leaderboard_account_values(_prices jsonb)
RETURNS TABLE(user_id uuid,username text,avatar_url text,cash_balance numeric,holdings_value numeric,options_value numeric,total_value numeric,created_at timestamptz,value_complete boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $function$
WITH quotes AS (
 SELECT key AS ticker, CASE WHEN jsonb_typeof(value)='number' THEN (value::text)::numeric ELSE NULL END AS price
 FROM jsonb_each(CASE WHEN jsonb_typeof(_prices)='object' THEN _prices ELSE '{}'::jsonb END)
),stocks AS (
 SELECT h.user_id,SUM(h.quantity*COALESCE(q.price,h.average_cost)) AS value,bool_and(q.price IS NOT NULL AND q.price>0) AS complete
 FROM public.holdings h LEFT JOIN quotes q ON q.ticker=h.ticker AND q.price>0 GROUP BY h.user_id
),option_prices AS (
 SELECT o.*,q.price,
 CASE WHEN o.option_type='CALL' THEN greatest(0,q.price-o.strike_price) ELSE greatest(0,o.strike_price-q.price) END AS intrinsic,
 CASE WHEN o.entry_price IS NULL THEN NULL WHEN o.option_type='CALL' THEN greatest(0,o.entry_price-o.strike_price) ELSE greatest(0,o.strike_price-o.entry_price) END AS entry_intrinsic
 FROM public.options o LEFT JOIN quotes q ON q.ticker=o.ticker AND q.price>0 WHERE o.status='ACTIVE' AND o.expiration_date>now()
),opts AS (
 SELECT o.user_id,
 SUM(CASE WHEN o.price>0 THEN round((o.intrinsic+greatest(0,o.premium-COALESCE(o.entry_intrinsic,least(o.premium,o.intrinsic)))
 *least(1,greatest(0,extract(epoch FROM(o.expiration_date-now())))/greatest(1,extract(epoch FROM(o.expiration_date-o.created_at)))))*o.quantity*100,2) ELSE 0 END) AS value,
 bool_and(o.price IS NOT NULL AND o.price>0) AS complete FROM option_prices o GROUP BY o.user_id
)
SELECT p.user_id,p.username,p.avatar_url,p.cash_balance,round(COALESCE(s.value,0),2),COALESCE(o.value,0),
 CASE WHEN COALESCE(s.complete,true) AND COALESCE(o.complete,true) THEN round(p.cash_balance+COALESCE(s.value,0)+COALESCE(o.value,0),2) ELSE NULL END,
 p.created_at,COALESCE(s.complete,true) AND COALESCE(o.complete,true)
FROM public.profiles p LEFT JOIN stocks s ON s.user_id=p.user_id LEFT JOIN opts o ON o.user_id=p.user_id WHERE auth.uid() IS NOT NULL;
$function$;
REVOKE ALL ON FUNCTION public.leaderboard_account_values(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.leaderboard_account_values(jsonb) TO authenticated,service_role;