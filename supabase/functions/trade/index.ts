import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { optionQuote, optionValue } from "./pricing.ts";

// All virtual-money trades go through here. The price is looked up on the
// server (via the read-only stock-api function), never taken from the browser.

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const Ticker = z.string().regex(/^[A-Za-z.]{1,10}$/);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("stock"), ticker: Ticker, company: z.string().max(120), qty: z.number().int().min(1).max(100000), side: z.enum(["BUY", "SELL"]) }),
  z.object({ action: z.literal("league"), leagueId: z.string().uuid(), ticker: Ticker, company: z.string().max(120), qty: z.number().int().min(1).max(100000), side: z.enum(["BUY", "SELL"]) }),
  z.object({ action: z.literal("option_buy"), ticker: Ticker, company: z.string().max(120), type: z.enum(["CALL", "PUT"]), strikeOffset: z.number().min(-20).max(20), period: z.enum(["1d", "3d", "1w", "2w", "1m"]), qty: z.number().int().min(1).max(1000) }),
  z.object({ action: z.enum(["option_sell", "option_exercise"]), id: z.string().uuid() }),
]);

async function livePrice(auth: string, ticker: string) {
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/stock-api`, {
    method: "POST",
    headers: { Authorization: auth, apikey: Deno.env.get("SUPABASE_ANON_KEY")!, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "quote", symbol: ticker }),
  });
  if (!r.ok) throw new Error("Price unavailable");
  const q = await r.json();
  if (!(q?.price > 0)) throw new Error("Price unavailable");
  return { price: Number(q.price), changePercent: Number(q.changePercent) || 0 };
}

async function marketOpen(auth: string) {
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/stock-api`, {
    method: "POST",
    headers: { Authorization: auth, apikey: Deno.env.get("SUPABASE_ANON_KEY")!, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "clock" }),
  });
  if (!r.ok) throw new Error("Market status unavailable");
  return (await r.json())?.isOpen === true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);
  const url = Deno.env.get("SUPABASE_URL")!;
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: c } = await userClient.auth.getClaims(auth.replace("Bearer ", "")).catch(() => ({ data: null }));
  const userId = c?.claims?.sub;
  if (!userId) return json({ error: "Unauthorized" }, 401);

  let body;
  try { body = Body.parse(await req.json()); } catch { return json({ error: "Invalid request" }, 400); }
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  try {
    // Trades only during real exchange hours (Alpaca clock, server-side).
    if (!(await marketOpen(auth))) return json({ error: "The market is closed. Trades can only happen during real market hours (9:30am–4:00pm ET on trading days)." }, 403);
    let rpc;
    if (body.action === "stock" || body.action === "league") {
      const { price } = await livePrice(auth, body.ticker);
      rpc = body.action === "stock"
        ? await admin.rpc("srv_stock_trade", { _user: userId, _ticker: body.ticker, _company: body.company, _qty: body.qty, _side: body.side, _price: price })
        : await admin.rpc("srv_league_trade", { _user: userId, _league_id: body.leagueId, _ticker: body.ticker, _company: body.company, _qty: body.qty, _side: body.side, _price: price });
      if (rpc.error) return json({ error: rpc.error.message }, 400);
      return json({ cash: rpc.data, price });
    }
    if (body.action === "option_buy") {
      const q = await livePrice(auth, body.ticker);
      const o = optionQuote(q.price, q.changePercent, body.type, body.strikeOffset, body.period);
      rpc = await admin.rpc("srv_option_buy_v2", { _user: userId, _ticker: body.ticker, _company: body.company, _type: body.type, _strike: o.strike, _premium: o.premium, _qty: body.qty, _expires: o.expires.toISOString(), _entry_price: q.price });
      if (rpc.error) return json({ error: rpc.error.message }, 400);
      return json({ cash: rpc.data, premium: o.premium });
    }
    const { data: opt } = await admin.from("options").select("*").eq("id", body.id).eq("user_id", userId).maybeSingle();
    if (!opt) return json({ error: "Option not found" }, 404);
    const { price } = await livePrice(auth, opt.ticker);
    const value = optionValue(opt, price, body.action === "option_sell");
    if (body.action === "option_exercise" && value <= 0) return json({ error: "This option is out of the money" }, 400);
    rpc = await admin.rpc("srv_option_close", { _user: userId, _id: body.id, _status: body.action === "option_sell" ? "SOLD" : "EXERCISED", _value: value });
    if (rpc.error) return json({ error: rpc.error.message }, 400);
    return json({ cash: rpc.data, value });
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "Trade failed" }, 502);
  }
});
