import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// Real-time stock data from Alpha Vantage API
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface AlphaVantageGlobalQuote {
  "Global Quote": {
    "01. symbol": string;
    "02. open": string;
    "03. high": string;
    "04. low": string;
    "05. price": string;
    "06. volume": string;
    "07. latest trading day": string;
    "08. previous close": string;
    "09. change": string;
    "10. change percent": string;
  };
}

interface AlphaVantageSearchResult {
  bestMatches: Array<{
    "1. symbol": string;
    "2. name": string;
    "3. type": string;
    "4. region": string;
    "8. currency": string;
  }>;
}

// Cache to avoid hitting API rate limits (5 calls/min on free tier)
const cache = new Map<string, { data: unknown; timestamp: number }>();
const CACHE_TTL = 60000; // 1 minute cache

function getCached<T>(key: string): T | null {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data as T;
  }
  return null;
}

function setCache(key: string, data: unknown): void {
  cache.set(key, { data, timestamp: Date.now() });
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const ALPHA_VANTAGE_API_KEY = Deno.env.get('ALPHA_VANTAGE_API_KEY');
    if (!ALPHA_VANTAGE_API_KEY) {
      console.error('ALPHA_VANTAGE_API_KEY is not configured');
      return new Response(
        JSON.stringify({ error: 'Stock API not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Support both query params (GET) and body (POST)
    let action: string | null = null;
    let symbol: string | null = null;

    const url = new URL(req.url);
    action = url.searchParams.get('action');
    symbol = url.searchParams.get('symbol');

    // If not in query params, try body
    if (!action && req.method === 'POST') {
      try {
        const body = await req.json();
        action = body.action || null;
        symbol = body.symbol || null;
      } catch {
        console.log('No JSON body or invalid JSON');
      }
    }

    console.log(`Stock API request: action=${action}, symbol=${symbol}`);

    if (action === 'quote' && symbol) {
      // Check cache first
      const cacheKey = `quote_${symbol}`;
      const cachedResult = getCached<unknown>(cacheKey);
      if (cachedResult) {
        console.log(`Cache hit for ${symbol}`);
        return new Response(
          JSON.stringify(cachedResult),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Get real-time quote from Alpha Vantage
      const quoteResponse = await fetch(
        `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${ALPHA_VANTAGE_API_KEY}`
      );
      
      if (!quoteResponse.ok) {
        const errorText = await quoteResponse.text();
        console.error(`Alpha Vantage API error: ${quoteResponse.status} - ${errorText}`);
        return new Response(
          JSON.stringify({ error: 'Failed to fetch stock quote' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const quoteData: AlphaVantageGlobalQuote = await quoteResponse.json();
      const quote = quoteData["Global Quote"];
      
      if (!quote || !quote["05. price"]) {
        console.error(`No quote data for ${symbol}:`, quoteData);
        return new Response(
          JSON.stringify({ error: 'No data available for this symbol' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const price = parseFloat(quote["05. price"]);
      const change = parseFloat(quote["09. change"]);
      const changePercent = parseFloat(quote["10. change percent"].replace('%', ''));

      const result = {
        ticker: symbol,
        name: symbol, // Alpha Vantage GLOBAL_QUOTE doesn't include company name
        price: price,
        change: change,
        changePercent: changePercent,
        high: parseFloat(quote["03. high"]),
        low: parseFloat(quote["04. low"]),
        open: parseFloat(quote["02. open"]),
        previousClose: parseFloat(quote["08. previous close"]),
        marketCap: 'N/A',
        sector: 'Unknown',
      };

      setCache(cacheKey, result);
      console.log(`Quote for ${symbol}:`, result);

      return new Response(
        JSON.stringify(result),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'batch' && symbol) {
      // Get quotes for multiple symbols - Alpha Vantage has rate limits so we use cache aggressively
      const symbols = symbol.split(',').slice(0, 5); // Limit to 5 symbols due to rate limits
      const results = [];

      for (const sym of symbols) {
        const trimmedSym = sym.trim();
        const cacheKey = `quote_${trimmedSym}`;
        
        // Check cache first
        const cachedResult = getCached<{ ticker: string; price: number; change: number; changePercent: number; high: number; low: number }>(cacheKey);
        if (cachedResult) {
          results.push({
            ticker: cachedResult.ticker,
            price: cachedResult.price,
            change: cachedResult.change,
            changePercent: cachedResult.changePercent,
            high: cachedResult.high,
            low: cachedResult.low,
          });
          continue;
        }

        try {
          const quoteResponse = await fetch(
            `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${trimmedSym}&apikey=${ALPHA_VANTAGE_API_KEY}`
          );
          
          if (quoteResponse.ok) {
            const quoteData: AlphaVantageGlobalQuote = await quoteResponse.json();
            const quote = quoteData["Global Quote"];
            
            if (quote && quote["05. price"]) {
              const quoteResult = {
                ticker: trimmedSym,
                price: parseFloat(quote["05. price"]),
                change: parseFloat(quote["09. change"]),
                changePercent: parseFloat(quote["10. change percent"].replace('%', '')),
                high: parseFloat(quote["03. high"]),
                low: parseFloat(quote["04. low"]),
              };
              
              setCache(cacheKey, quoteResult);
              results.push(quoteResult);
            }
          }
        } catch (error) {
          console.error(`Error fetching ${trimmedSym}:`, error);
        }
        
        // Add small delay between requests to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 250));
      }

      console.log(`Batch quotes for ${symbols.length} symbols:`, results.length, 'successful');

      return new Response(
        JSON.stringify({ quotes: results }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'search' && symbol) {
      // Check cache first
      const cacheKey = `search_${symbol}`;
      const cachedResult = getCached<{ results: unknown[] }>(cacheKey);
      if (cachedResult) {
        console.log(`Cache hit for search: ${symbol}`);
        return new Response(
          JSON.stringify(cachedResult),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Search for stocks
      const searchResponse = await fetch(
        `https://www.alphavantage.co/query?function=SYMBOL_SEARCH&keywords=${encodeURIComponent(symbol)}&apikey=${ALPHA_VANTAGE_API_KEY}`
      );

      if (!searchResponse.ok) {
        const errorText = await searchResponse.text();
        console.error(`Alpha Vantage search error: ${searchResponse.status} - ${errorText}`);
        return new Response(
          JSON.stringify({ error: 'Failed to search stocks' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const searchData: AlphaVantageSearchResult = await searchResponse.json();
      
      // Filter to US stocks and limit results
      const results = searchData.bestMatches
        ?.filter((stock) => stock["4. region"] === "United States" && stock["8. currency"] === "USD")
        ?.slice(0, 10)
        ?.map((stock) => ({
          ticker: stock["1. symbol"],
          name: stock["2. name"],
        })) || [];

      const searchResult = { results };
      setCache(cacheKey, searchResult);
      
      console.log(`Search for "${symbol}": ${results.length} results`);

      return new Response(
        JSON.stringify(searchResult),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action or missing parameters' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Stock API error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
