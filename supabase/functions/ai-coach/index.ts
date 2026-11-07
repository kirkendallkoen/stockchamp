import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { generateResponse, GatewayError } from "npm:@lovable.dev/ai-gateway";

// AI trading coach: answers questions using the player's own virtual portfolio
// and real quotes (via the read-only stock-api). Never places trades.

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const Body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) })).min(1).max(20),
});

const SYSTEM = `You are "Coach", a friendly trading coach inside StockSim, a paper-trading game that uses fake money and real market prices.
Help the player decide what to research, buy, sell or hold. Give concrete, practical ideas with clear reasoning (diversification, risk, position size, trends, puts/calls basics).
Use the portfolio data provided. You do not have live news or prices beyond what is given; say so when relevant and never invent prices.
Keep answers short (under 180 words), use plain language and short "- " bullet lines. Plain text only: no markdown, no asterisks or bold. Remind them briefly when helpful that this is education with virtual money, not financial advice.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return json({ error: "Sign in required" }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const db = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: c } = await db.auth.getClaims(auth.replace("Bearer ", "")).catch(() => ({ data: null }));
    const userId = c?.claims?.sub as string | undefined;
    if (!userId) return json({ error: "Sign in required" }, 401);

    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Invalid request" }, 400);

    const [{ data: profile }, { data: holdings }] = await Promise.all([
      db.from("profiles").select("cash_balance").eq("user_id", userId).maybeSingle(),
      db.from("holdings").select("ticker, company_name, quantity, average_cost").eq("user_id", userId),
    ]);

    let prices: Record<string, number> = {};
    if (holdings?.length) {
      const r = await fetch(`${url}/functions/v1/stock-api`, {
        method: "POST",
        headers: { Authorization: auth, apikey: anon, "Content-Type": "application/json" },
        body: JSON.stringify({ action: "batch", symbol: holdings.slice(0, 50).map((h) => h.ticker).join(",") }),
      });
      if (r.ok) {
        const q = await r.json();
        for (const x of q?.quotes ?? []) if (x?.price > 0) prices[x.symbol] = Number(x.price);
      }
    }

    const lines = (holdings ?? []).map((h) => {
      const p = prices[h.ticker];
      const pl = p ? ` now $${p.toFixed(2)} (${(((p - Number(h.average_cost)) / Number(h.average_cost)) * 100).toFixed(1)}%)` : "";
      return `- ${h.ticker} (${h.company_name}): ${h.quantity} sh @ avg $${Number(h.average_cost).toFixed(2)}${pl}`;
    });
    const context = `Player portfolio:\nCash: $${Number(profile?.cash_balance ?? 0).toFixed(2)}\nHoldings:\n${lines.join("\n") || "- none"}`;

    const res = await generateResponse({
      model: "openai/gpt-6-astra",
      instructions: `${SYSTEM}\n\n${context}`,
      input: parsed.data.messages.map((m) => ({ role: m.role, content: m.content })),
      reasoning: { effort: "low" },
    });
    const reply = (res as { output_text?: string }).output_text ??
      ((res as any).output ?? []).flatMap((o: any) => o.content ?? []).filter((c: any) => c.type === "output_text").map((c: any) => c.text).join("");
    return json({ reply: reply || "Sorry, I couldn't come up with an answer. Try asking another way." });
  } catch (e) {
    if (e instanceof GatewayError) {
      console.error("gateway", e.code, e.httpStatus, e.ids);
      if (e.httpStatus === 429) return json({ error: "Coach is busy right now. Try again in a minute." }, 429);
      if (e.httpStatus === 402) return json({ error: "AI credits have run out." }, 402);
    } else console.error(e);
    return json({ error: "Coach is unavailable right now." }, 500);
  }
});
