import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface StockQuote {
  c: number;  // Current price
  d: number;  // Change
  dp: number; // Percent change
  h: number;  // High price of the day
  l: number;  // Low price of the day
  o: number;  // Open price of the day
  pc: number; // Previous close price
  t: number;  // Timestamp
}

interface StockProfile {
  country: string;
  currency: string;
  exchange: string;
  ipo: string;
  marketCapitalization: number;
  name: string;
  phone: string;
  shareOutstanding: number;
  ticker: string;
  weburl: string;
  logo: string;
  finnhubIndustry: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const FINNHUB_API_KEY = Deno.env.get('FINNHUB_API_KEY');
    if (!FINNHUB_API_KEY) {
      console.error('FINNHUB_API_KEY is not configured');
      return new Response(
        JSON.stringify({ error: 'Stock API not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const url = new URL(req.url);
    const action = url.searchParams.get('action');
    const symbol = url.searchParams.get('symbol');

    console.log(`Stock API request: action=${action}, symbol=${symbol}`);

    if (action === 'quote' && symbol) {
      // Get real-time quote for a single stock
      const quoteResponse = await fetch(
        `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${FINNHUB_API_KEY}`
      );
      
      if (!quoteResponse.ok) {
        const errorText = await quoteResponse.text();
        console.error(`Finnhub API error: ${quoteResponse.status} - ${errorText}`);
        return new Response(
          JSON.stringify({ error: 'Failed to fetch stock quote' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const quote: StockQuote = await quoteResponse.json();
      
      // Also fetch company profile for company name
      const profileResponse = await fetch(
        `https://finnhub.io/api/v1/stock/profile2?symbol=${symbol}&token=${FINNHUB_API_KEY}`
      );
      
      let profile: StockProfile | null = null;
      if (profileResponse.ok) {
        profile = await profileResponse.json();
      }

      const result = {
        ticker: symbol,
        name: profile?.name || symbol,
        price: quote.c,
        change: quote.d,
        changePercent: quote.dp,
        high: quote.h,
        low: quote.l,
        open: quote.o,
        previousClose: quote.pc,
        marketCap: profile?.marketCapitalization ? `${(profile.marketCapitalization / 1000).toFixed(2)}B` : 'N/A',
        sector: profile?.finnhubIndustry || 'Unknown',
      };

      console.log(`Quote for ${symbol}:`, result);

      return new Response(
        JSON.stringify(result),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'batch' && symbol) {
      // Get quotes for multiple symbols
      const symbols = symbol.split(',');
      const results = [];

      for (const sym of symbols) {
        try {
          const quoteResponse = await fetch(
            `https://finnhub.io/api/v1/quote?symbol=${sym.trim()}&token=${FINNHUB_API_KEY}`
          );
          
          if (quoteResponse.ok) {
            const quote: StockQuote = await quoteResponse.json();
            
            // Skip if no valid price data
            if (quote.c === 0) {
              console.log(`No data for ${sym}`);
              continue;
            }

            results.push({
              ticker: sym.trim(),
              price: quote.c,
              change: quote.d,
              changePercent: quote.dp,
              high: quote.h,
              low: quote.l,
            });
          }
        } catch (error) {
          console.error(`Error fetching ${sym}:`, error);
        }
      }

      console.log(`Batch quotes for ${symbols.length} symbols:`, results.length, 'successful');

      return new Response(
        JSON.stringify({ quotes: results }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'search' && symbol) {
      // Search for stocks by name or ticker
      const searchResponse = await fetch(
        `https://finnhub.io/api/v1/search?q=${encodeURIComponent(symbol)}&token=${FINNHUB_API_KEY}`
      );

      if (!searchResponse.ok) {
        const errorText = await searchResponse.text();
        console.error(`Finnhub search error: ${searchResponse.status} - ${errorText}`);
        return new Response(
          JSON.stringify({ error: 'Failed to search stocks' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const searchData = await searchResponse.json();
      
      // Filter to US stocks only and limit results
      const results = searchData.result
        ?.filter((stock: { type: string }) => stock.type === 'Common Stock')
        ?.slice(0, 10)
        ?.map((stock: { symbol: string; description: string }) => ({
          ticker: stock.symbol,
          name: stock.description,
        })) || [];

      console.log(`Search for "${symbol}": ${results.length} results`);

      return new Response(
        JSON.stringify({ results }),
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
