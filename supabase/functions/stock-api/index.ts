import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import {
  MARKET_DATA_BASE,
  MARKET_DATA_FEED,
  MAX_BATCH_SYMBOLS,
  HISTORY_RANGES,
  HISTORY_RANGE_NAMES,
  isHistoryRange,
  historyWindow,
  marketDataUrl,
  parseSymbols,
  snapshotToQuote,
  barsToHistory,
  NEWS_CATEGORIES,
  matchesCategory,
  newsUrl,
  normalizeNews,
  type NewsArticle,
  type NewsCategory,
  type HistoryRange,
  type LiveQuote,
} from "./quotes.ts";

// Read-only Alpaca market-data proxy.
//
// - Credentials live in Cloud secrets (ALPACA_API_KEY_ID / ALPACA_SECRET_KEY)
//   and are never sent to the browser.
// - Callers must be signed in; the JWT is verified here in code.
// - Only GET requests to the market-data host are ever made, so this function
//   cannot place, cancel or read brokerage orders, and it never writes to the
//   database. Buying and selling stay virtual-money operations in the app.

const QUOTE_CACHE_TTL_MS = 20_000;
const HISTORY_CACHE_TTL_MS = 60_000;
const NEWS_CACHE_TTL_MS = 120_000;

const cache = new Map<string, { data: unknown; expiresAt: number }>();

function cacheGet<T>(key: string): T | null {
  const hit = cache.get(key);
  if (hit && Date.now() < hit.expiresAt) return hit.data as T;
  return null;
}

function cacheSet(key: string, data: unknown, ttl: number): void {
  cache.set(key, { data, expiresAt: Date.now() + ttl });
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const RequestBody = z.object({
  action: z.enum(["quote", "batch", "history", "news", "clock"]),
  symbol: z.string().max(2000).optional(),
  category: z.enum(NEWS_CATEGORIES as unknown as [NewsCategory, ...NewsCategory[]]).optional(),
  pageToken: z.string().max(500).optional(),
  range: z.enum(HISTORY_RANGE_NAMES as [HistoryRange, ...HistoryRange[]]).optional(),
});

async function alpacaJson(url: string, keyId: string, secret: string): Promise<unknown> {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      "APCA-API-KEY-ID": keyId,
      "APCA-API-SECRET-KEY": secret,
      "Accept": "application/json",
    },
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Alpaca ${response.status}: ${detail.slice(0, 200)}`);
  }

  return await response.json();
}

// One snapshots call prices every symbol that is not already cached.
async function fetchQuotes(
  symbols: string[],
  keyId: string,
  secret: string,
): Promise<LiveQuote[]> {
  const missing = symbols.filter((symbol) => !cacheGet<LiveQuote>(`quote_${symbol}`));

  if (missing.length > 0) {
    const url = marketDataUrl("snapshots", {
      symbols: missing.join(","),
      feed: MARKET_DATA_FEED,
    });
    const payload = await alpacaJson(url, keyId, secret) as Record<string, unknown>;

    for (const symbol of missing) {
      const quote = snapshotToQuote(symbol, payload?.[symbol]);
      if (quote) cacheSet(`quote_${symbol}`, quote, QUOTE_CACHE_TTL_MS);
    }
  }

  return symbols
    .map((symbol) => cacheGet<LiveQuote>(`quote_${symbol}`))
    .filter((quote): quote is LiveQuote => quote !== null);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const keyId = Deno.env.get("ALPACA_API_KEY_ID");
    const secret = Deno.env.get("ALPACA_SECRET_KEY");

    if (!keyId || !secret) {
      console.error("Alpaca credentials are not configured");
      return json({ error: "Stock API not configured" }, 500);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Unauthorized" }, 401);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: claims, error: claimsError } = await supabase.auth.getClaims(
      authHeader.replace("Bearer ", ""),
    );
    if (claimsError || !claims?.claims) {
      return json({ error: "Unauthorized" }, 401);
    }

    const url = new URL(req.url);
    let action = url.searchParams.get("action");
    let symbol = url.searchParams.get("symbol");
    let rangeParam = url.searchParams.get("range");
    let category: NewsCategory = "market";
    let pageToken: string | undefined;

    if (!action && req.method === "POST") {
      let body: unknown;
      try {
        body = await req.json();
      } catch {
        return json({ error: "Invalid JSON body" }, 400);
      }

      const parsed = RequestBody.safeParse(body);
      if (!parsed.success) {
        return json({ error: parsed.error.flatten().fieldErrors }, 400);
      }
      action = parsed.data.action;
      symbol = parsed.data.symbol ?? null;
      rangeParam = parsed.data.range ?? null;
      category = parsed.data.category ?? "market";
      pageToken = parsed.data.pageToken;
    }

    if (action === "clock") {
      // Real exchange session from Alpaca's read-only clock + calendar (handles holidays/early closes).
      let clock = cacheGet<Record<string, unknown>>("clock");
      if (!clock) {
        const base = "https://paper-api.alpaca.markets/v2";
        const c = await alpacaJson(`${base}/clock`, keyId, secret) as Record<string, string | boolean>;
        const day = String(c.timestamp).slice(0, 10);
        const cal = await alpacaJson(`${base}/calendar?start=${day}&end=${day}`, keyId, secret) as Array<Record<string, string>>;
        const today = cal.find((d) => d.date === day);
        clock = {
          isOpen: !!c.is_open,
          timestamp: c.timestamp,
          nextOpen: c.next_open,
          nextClose: c.next_close,
          today: today ? { date: today.date, open: today.open, close: today.close } : null,
        };
        cacheSet("clock", clock, 20_000);
      }
      return json(clock);
    }

    if (action === "quote" && symbol) {
      const symbols = parseSymbols(symbol, 1);
      if (!symbols) return json({ error: "Invalid symbol" }, 400);

      const quotes = await fetchQuotes(symbols, keyId, secret);
      if (quotes.length === 0) {
        return json({ error: "No data available for this symbol" }, 404);
      }
      return json(quotes[0]);
    }

    if (action === "batch" && symbol) {
      const symbols = parseSymbols(symbol, MAX_BATCH_SYMBOLS);
      if (!symbols) {
        return json({ error: `Invalid symbol list (max ${MAX_BATCH_SYMBOLS})` }, 400);
      }

      const quotes = await fetchQuotes(symbols, keyId, secret);
      return json({ quotes });
    }

    if (action === "history" && symbol) {
      const symbols = parseSymbols(symbol, 1);
      if (!symbols) return json({ error: "Invalid symbol" }, 400);

      if (rangeParam && !isHistoryRange(rangeParam)) {
        return json(
          { error: `Unsupported range. Use ${HISTORY_RANGE_NAMES.join(", ")}` },
          400,
        );
      }
      const range: HistoryRange = isHistoryRange(rangeParam) ? rangeParam : "1M";
      const { timeframe, limit } = HISTORY_RANGES[range];
      const { start, end } = historyWindow(range);

      const cacheKey = `history_${symbols[0]}_${range}`;
      let bars = cacheGet<unknown[]>(cacheKey) as ReturnType<typeof barsToHistory> | null;

      if (!bars) {
        const barsUrl = marketDataUrl(`${symbols[0]}/bars`, {
          timeframe,
          feed: MARKET_DATA_FEED,
          limit,
          start,
          end,
        });
        const payload = await alpacaJson(barsUrl, keyId, secret);
        bars = barsToHistory(payload);
        if (bars.length > 0) cacheSet(cacheKey, bars, HISTORY_CACHE_TTL_MS);
      }

      if (bars.length === 0) {
        return json({ error: "No price history for this symbol" }, 404);
      }

      return json({ ticker: symbols[0], range, bars });
    }

    if (action === "news") {
      const symbols = symbol ? parseSymbols(symbol, 10) : [];
      if (symbol && !symbols) return json({ error: "Invalid symbol" }, 400);
      const cacheKey = `news_${(symbols ?? []).join(",")}_${category}_${pageToken ?? ""}`;
      const cached = cacheGet<unknown>(cacheKey);
      if (cached) return json(cached);

      // Keyword categories may discard articles, so scan up to 3 pages of 50.
      const articles: NewsArticle[] = [];
      let token = pageToken;
      for (let i = 0; i < 3 && articles.length < 20; i++) {
        const page = normalizeNews(await alpacaJson(newsUrl({ symbols: symbols ?? [], limit: 50, pageToken: token }), keyId, secret));
        articles.push(...page.articles.filter((a) => matchesCategory(a, category)));
        token = page.nextPageToken ?? undefined;
        if (!token) break;
      }
      const result = { articles, nextPageToken: token ?? null, fetchedAt: new Date().toISOString(), source: "Alpaca news feed" };
      cacheSet(cacheKey, result, NEWS_CACHE_TTL_MS);
      return json(result);
    }

    return json({ error: "Invalid action or missing parameters" }, 400);
  } catch (error) {
    console.error("Stock API error:", error);
    return json({ error: "Internal server error" }, 500);
  }
});
