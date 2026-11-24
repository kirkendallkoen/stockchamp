CREATE OR REPLACE FUNCTION public.leaderboard_account_values(_prices jsonb)
RETURNS TABLE(user_id uuid, username text, avatar_url text, cash_balance numeric, holdings_value numeric, options_value numeric, total_value numeric, created_at timestamptz, value_complete boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $function$
WITH quotes AS (
 SELECT key AS ticker, CASE WHEN jsonb_typeof(value)='number' THEN (value::text)::numeric ELSE NULL END AS price
 FROM jsonb_each(CASE WHEN jsonb_typeof(_prices)='object' THEN _prices ELSE '{}'::jsonb END)
), stocks AS (
 SELECT h.user_id, SUM(h.quantity * COALESCE(q.price, h.average_cost)) AS value,
 bool_and(q.price IS NOT NULL AND q.price > 0) AS complete
 FROM public.holdings h LEFT JOIN quotes q ON q.ticker=h.ticker AND q.price > 0 GROUP BY h.user_id
), opts AS (
 SELECT o.user_id,
 SUM(CASE WHEN q.price > 0 THEN round((CASE WHEN o.option_type='CALL' THEN greatest(0, q.price-o.strike_price) ELSE greatest(0, o.strike_price-q.price) END
 + greatest(0,extract(epoch FROM (o.expiration_date-now())))/(7*86400)*o.premium*0.3)*o.quantity*100,2) ELSE 0 END) AS value,
 bool_and(q.price IS NOT NULL AND q.price > 0) AS complete
 FROM public.options o LEFT JOIN quotes q ON q.ticker=o.ticker AND q.price > 0
 WHERE o.status='ACTIVE' AND o.expiration_date > now() GROUP BY o.user_id
)
SELECT p.user_id,p.username,p.avatar_url,p.cash_balance,round(COALESCE(s.value,0),2),COALESCE(o.value,0),
 CASE WHEN COALESCE(s.complete,true) AND COALESCE(o.complete,true) THEN round(p.cash_balance+COALESCE(s.value,0)+COALESCE(o.value,0),2) ELSE NULL END,
 p.created_at, COALESCE(s.complete,true) AND COALESCE(o.complete,true)
FROM public.profiles p LEFT JOIN stocks s ON s.user_id=p.user_id LEFT JOIN opts o ON o.user_id=p.user_id
WHERE auth.uid() IS NOT NULL;
$function$;
REVOKE ALL ON FUNCTION public.leaderboard_account_values(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leaderboard_account_values(jsonb) TO authenticated, service_role;
COMMENT ON FUNCTION public.leaderboard_account_values(jsonb) IS 'Read-only estimated account totals; prices never affect trades, saved balances or XP. Individual positions remain private.';