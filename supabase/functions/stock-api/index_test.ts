import { assertEquals, assertThrows, assert } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import {
  MARKET_DATA_FEED,
  barsToHistory,
  historyWindow,
  isHistoryRange,
  marketDataUrl,
  parseSymbols,
  snapshotToQuote,
} from "./quotes.ts";

Deno.test("parseSymbols uppercases and dedupes a valid list", () => {
  assertEquals(parseSymbols("aapl, MSFT,aapl"), ["AAPL", "MSFT"]);
});

Deno.test("parseSymbols rejects symbols that are not plain tickers", () => {
  assertEquals(parseSymbols("AAPL; DROP TABLE holdings"), null);
  assertEquals(parseSymbols("AAPL'--"), null);
  assertEquals(parseSymbols(""), null);
  assertEquals(parseSymbols(null), null);
});

Deno.test("parseSymbols rejects lists over the batch limit", () => {
  const tooMany = Array.from({ length: 5 }, (_, i) => `AAA${i}`).join(",");
  assertEquals(parseSymbols(tooMany, 4), null);
  assertEquals(parseSymbols("AAA0,AAA1,AAA2", 4)?.length, 3);
});

Deno.test("marketDataUrl builds a read-only snapshots read with the iex feed", () => {
  const url = marketDataUrl("snapshots", { symbols: "AAPL,MSFT", feed: MARKET_DATA_FEED });
  assertEquals(
    url,
    "https://data.alpaca.markets/v2/stocks/snapshots?symbols=AAPL%2CMSFT&feed=iex",
  );
});

Deno.test("marketDataUrl refuses brokerage order, position and account paths", () => {
  assertThrows(() => marketDataUrl("orders"));
  assertThrows(() => marketDataUrl("AAPL/orders"));
  assertThrows(() => marketDataUrl("positions"));
  assertThrows(() => marketDataUrl("account"));
});

Deno.test("marketDataUrl refuses paths that are not plain ticker reads", () => {
  assertThrows(() => marketDataUrl("../../secrets"));
  assertThrows(() => marketDataUrl("https://evil.example/x"));
  assertThrows(() => marketDataUrl("AAPL/bars?feed=sip&limit=999999"));
});

Deno.test("snapshotToQuote uses the last trade against the previous close", () => {
  const quote = snapshotToQuote("AAPL", {
    latestTrade: { p: 344.6 },
    prevDailyBar: { c: 349.55 },
    dailyBar: { o: 353.9, h: 355.29, l: 342.1, c: 344.6, v: 3422622 },
  });

  assertEquals(quote, {
    ticker: "AAPL",
    price: 344.6,
    change: -4.95,
    changePercent: -1.42,
    high: 355.29,
    low: 342.1,
    open: 353.9,
    previousClose: 349.55,
    volume: 3422622,
  });
});

Deno.test("snapshotToQuote returns null when there is no usable price", () => {
  assertEquals(snapshotToQuote("AAPL", null), null);
  assertEquals(snapshotToQuote("AAPL", {}), null);
  assertEquals(snapshotToQuote("AAPL", { latestTrade: { p: 0 } }), null);
});

Deno.test("barsToHistory keeps valid bars and drops malformed ones", () => {
  const bars = barsToHistory({
    bars: [
      { t: "2026-11-05T05:00:00Z", o: 353.9, h: 355.29, l: 342.1, c: 344.6, v: 3422622 },
      { t: 12345, c: 344.6 },
      { t: "2026-11-04T05:00:00Z", c: "344.6" },
    ],
  });

  assertEquals(bars.length, 1);
  assertEquals(bars[0].price, 344.6);
  assertEquals(bars[0].date, "2026-11-05T05:00:00Z");
});

Deno.test("barsToHistory returns nothing for an unexpected payload", () => {
  assertEquals(barsToHistory(null), []);
  assertEquals(barsToHistory({}), []);
});

Deno.test("isHistoryRange only accepts the ranges the function supports", () => {
  assertEquals(isHistoryRange("1M"), true);
  assertEquals(isHistoryRange("5Y"), false);
  assertEquals(isHistoryRange(null), false);
});

Deno.test("historyWindow asks for a real date span, not just today", () => {
  const now = new Date("2026-11-05T20:00:00Z");

  assertEquals(historyWindow("1M", now), {
    start: "2026-09-21T20:00:00Z",
    end: "2026-11-05T20:00:00Z",
  });

  // Longer ranges must reach further back.
  const day = historyWindow("1D", now);
  const year = historyWindow("1Y", now);
  assert(day.start > year.start);
  assert(day.start < year.end);
});

import { matchesCategory as _mc, newsUrl as _nu, normalizeNews as _nn } from "./quotes.ts";
Deno.test("news: url targets Alpaca news with symbols and page token", () => {
  const u = new URL(_nu({ symbols: ["AAPL"], limit: 50, pageToken: "abc" }));
  if (u.host !== "data.alpaca.markets" || u.pathname !== "/v1beta1/news") throw new Error(u.toString());
  if (u.searchParams.get("symbols") !== "AAPL" || u.searchParams.get("page_token") !== "abc") throw new Error("params");
});
Deno.test("news: categories by keyword and symbols", () => {
  const { articles } = _nn({ news: [
    { id: 1, headline: "Apple beats Q3 earnings", summary: "", symbols: ["AAPL"], url: "u", created_at: "t" },
    { id: 2, headline: "Fed holds interest rates", summary: "", symbols: [], url: "u", created_at: "t" },
  ] });
  if (!_mc(articles[0], "earnings") || _mc(articles[1], "earnings")) throw new Error("earnings");
  if (!_mc(articles[1], "economic") || _mc(articles[1], "company")) throw new Error("economic/company");
});
