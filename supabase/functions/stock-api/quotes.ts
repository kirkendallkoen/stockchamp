// Side-effect-free helpers for the Alpaca quote function.
//
// Every URL this module produces is a read-only market-data GET on
// https://data.alpaca.markets. Nothing here can reach a brokerage order,
// position or account endpoint — that is what keeps this app's trading
// strictly virtual.

export const MARKET_DATA_BASE = "https://data.alpaca.markets/v2/stocks";
export const MARKET_DATA_FEED = "iex";
export const MAX_BATCH_SYMBOLS = 200;

const SYMBOL_PATTERN = /^[A-Z][A-Z0-9.\-]{0,9}$/;

// Words that belong to the trading API, never to market-data reads.
const TRADING_PATH_WORDS = new Set(["order", "orders", "positions", "account"]);

export interface LiveQuote {
  ticker: string;
  price: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
  volume: number;
}

export interface HistoryPoint {
  date: string;
  price: number;
  open: number;
  high: number;
  low: number;
  volume: number;
}

// `days` is how far back to ask Alpaca for: its bars endpoint only covers the
// current day unless an explicit window is given.
export const HISTORY_RANGES = {
  "1D": { timeframe: "5Minute", limit: 78, days: 3 },
  "1W": { timeframe: "1Hour", limit: 40, days: 12 },
  "1M": { timeframe: "1Day", limit: 30, days: 45 },
  "3M": { timeframe: "1Day", limit: 66, days: 110 },
  "1Y": { timeframe: "1Week", limit: 52, days: 400 },
} as const;

export type HistoryRange = keyof typeof HISTORY_RANGES;

export const HISTORY_RANGE_NAMES = Object.keys(HISTORY_RANGES) as HistoryRange[];

export function isHistoryRange(value: string | null | undefined): value is HistoryRange {
  return !!value && Object.prototype.hasOwnProperty.call(HISTORY_RANGES, value);
}

// The date span to request for a chart range, as RFC3339 UTC strings.
export function historyWindow(range: HistoryRange, now = new Date()): { start: string; end: string } {
  const { days } = HISTORY_RANGES[range];
  const end = `${now.toISOString().split(".")[0]}Z`;
  const start = `${new Date(now.getTime() - days * 86_400_000).toISOString().split(".")[0]}Z`;
  return { start, end };
}

function finite(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

// Turn a comma-separated symbol list into validated uppercase symbols.
// Returns null when anything is malformed, empty, or over the limit.
export function parseSymbols(raw: string | null | undefined, max = MAX_BATCH_SYMBOLS): string[] | null {
  if (!raw || typeof raw !== "string") return null;

  const parts = raw.split(",").map((s) => s.trim().toUpperCase()).filter((s) => s.length > 0);
  if (parts.length === 0 || parts.length > max) return null;

  const out: string[] = [];
  for (const part of parts) {
    if (!SYMBOL_PATTERN.test(part)) return null;
    if (!out.includes(part)) out.push(part);
  }
  return out;
}

// Build a market-data URL, refusing anything that is not a read-only
// market-data path on the Alpaca data host.
export function marketDataUrl(path: string, params: Record<string, string | number> = {}): string {
  if (!/^[A-Z0-9.\-]+(\/[A-Z0-9.\-]+)?$/i.test(path)) {
    throw new Error(`Unsupported market-data path: ${path}`);
  }

  const segments = path.toLowerCase().split("/");
  if (segments.some((segment) => TRADING_PATH_WORDS.has(segment))) {
    throw new Error(`Path is not a market-data read: ${path}`);
  }

  const url = new URL(`${MARKET_DATA_BASE}/${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  const base = new URL(MARKET_DATA_BASE);
  if (url.origin !== base.origin || !url.pathname.startsWith("/v2/stocks/")) {
    throw new Error("URL escaped the market-data API");
  }

  return url.toString();
}

// Map one Alpaca snapshot entry onto the quote shape the app uses.
// Returns null when there is no usable last price.
export function snapshotToQuote(symbol: string, snapshot: unknown): LiveQuote | null {
  if (!snapshot || typeof snapshot !== "object") return null;

  const snap = snapshot as Record<string, unknown>;
  const daily = snap.dailyBar as Record<string, unknown> | undefined;
  const prev = snap.prevDailyBar as Record<string, unknown> | undefined;
  const minute = snap.minuteBar as Record<string, unknown> | undefined;
  const trade = snap.latestTrade as Record<string, unknown> | undefined;

  const price = finite(trade?.p) ?? finite(minute?.c) ?? finite(daily?.c);
  if (price === undefined || price <= 0) return null;

  const previousClose = finite(prev?.c) ?? finite(daily?.o) ?? price;
  const change = price - previousClose;
  const changePercent = previousClose > 0 ? (change / previousClose) * 100 : 0;

  return {
    ticker: symbol,
    price: round2(price),
    change: round2(change),
    changePercent: round2(changePercent),
    high: round2(finite(daily?.h) ?? price),
    low: round2(finite(daily?.l) ?? price),
    open: round2(finite(daily?.o) ?? price),
    previousClose: round2(previousClose),
    volume: finite(daily?.v) ?? 0,
  };
}

// Map an Alpaca bars payload onto chart points, dropping malformed bars.
export function barsToHistory(payload: unknown): HistoryPoint[] {
  const bars = (payload as { bars?: unknown })?.bars;
  if (!Array.isArray(bars)) return [];

  const out: HistoryPoint[] = [];
  for (const bar of bars) {
    const b = bar as Record<string, unknown>;
    const price = finite(b?.c);
    const timestamp = b?.t;
    if (price === undefined || price <= 0 || typeof timestamp !== "string") continue;

    out.push({
      date: timestamp,
      price: round2(price),
      open: round2(finite(b.o) ?? price),
      high: round2(finite(b.h) ?? price),
      low: round2(finite(b.l) ?? price),
      volume: finite(b.v) ?? 0,
    });
  }
  return out;
}

// ---- News (Alpaca /v1beta1/news, Benzinga-sourced) ----
export const NEWS_BASE = "https://data.alpaca.markets/v1beta1/news";
export const NEWS_CATEGORIES = ["market", "company", "earnings", "economic"] as const;
export type NewsCategory = typeof NEWS_CATEGORIES[number];

export interface NewsArticle {
  id: number;
  headline: string;
  summary: string;
  author: string;
  source: string;
  url: string;
  symbols: string[];
  createdAt: string;
  updatedAt: string;
  image: string | null;
}

const EARNINGS_RE = /\b(earnings|EPS|quarterly results|Q[1-4]\b|revenue|guidance|beats|misses|profit)\b/i;
const ECONOMIC_RE = /\b(Fed|Federal Reserve|FOMC|inflation|CPI|PPI|GDP|jobs report|payrolls|unemployment|interest rates?|rate (cut|hike)|Treasury|yields?|recession|tariffs?|economy|economic)\b/i;

/** Alpaca news has no category field, so categories are keyword-based. */
export function matchesCategory(a: NewsArticle, c: NewsCategory): boolean {
  const text = `${a.headline} ${a.summary}`;
  if (c === "company") return a.symbols.length > 0;
  if (c === "earnings") return EARNINGS_RE.test(text);
  if (c === "economic") return ECONOMIC_RE.test(text);
  return true;
}

export function newsUrl(params: { symbols?: string[]; limit: number; pageToken?: string }): string {
  const u = new URL(NEWS_BASE);
  u.searchParams.set("limit", String(params.limit));
  u.searchParams.set("sort", "desc");
  u.searchParams.set("include_content", "false");
  if (params.symbols?.length) u.searchParams.set("symbols", params.symbols.join(","));
  if (params.pageToken) u.searchParams.set("page_token", params.pageToken);
  return u.toString();
}

const stripHtml = (s: string) => s.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();

export function normalizeNews(payload: unknown): { articles: NewsArticle[]; nextPageToken: string | null } {
  const p = payload as { news?: unknown[]; next_page_token?: string | null };
  const articles = (p?.news ?? []).flatMap((raw) => {
    const n = raw as Record<string, unknown>;
    if (typeof n.headline !== "string" || typeof n.url !== "string" && n.url !== undefined) return [];
    const images = Array.isArray(n.images) ? n.images as { size?: string; url?: string }[] : [];
    return [{
      id: Number(n.id),
      headline: stripHtml(n.headline),
      summary: stripHtml(String(n.summary ?? "")),
      author: String(n.author ?? ""),
      source: String(n.source ?? "benzinga"),
      url: String(n.url ?? ""),
      symbols: Array.isArray(n.symbols) ? (n.symbols as string[]) : [],
      createdAt: String(n.created_at ?? ""),
      updatedAt: String(n.updated_at ?? n.created_at ?? ""),
      image: images.find((i) => i.size === "small")?.url ?? images[0]?.url ?? null,
    }];
  });
  return { articles, nextPageToken: p?.next_page_token ?? null };
}
