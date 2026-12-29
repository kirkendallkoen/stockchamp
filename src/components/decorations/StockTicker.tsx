import { useLivePrices, type LiveQuote } from '@/hooks/useStockApi';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

// Top stocks to show in the ticker
const TICKER_SYMBOLS = [
  'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'TSLA', 'BRK.B', 'JPM', 'V',
  'JNJ', 'WMT', 'PG', 'MA', 'HD', 'DIS', 'NFLX', 'PYPL', 'AMD', 'INTC'
];

const StockTicker = () => {
  const { quotes: liveQuotes, isLoading, isError, error } = useLivePrices();
  const byTicker = new Map(liveQuotes.map(q => [q.ticker, q]));
  const quotes: LiveQuote[] = TICKER_SYMBOLS
    .map(t => byTicker.get(t))
    .filter((q): q is LiveQuote => !!q);

  if (isLoading || quotes.length === 0) {
    return (
      <div className="w-full overflow-hidden bg-card/80 backdrop-blur-sm border-b border-border py-2">
        <div className="flex gap-8 items-center justify-center text-muted-foreground text-sm">
          {isError ? error?.message || 'Market data is unavailable. Try refreshing.' : 'Loading real-time market data...'}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full overflow-hidden bg-card/80 backdrop-blur-sm border-b border-border py-2">
      <div className="animate-ticker flex gap-8 whitespace-nowrap">
        {[...quotes, ...quotes].map((stock, i) => {
          const isGain = stock.changePercent >= 0;
          
          return (
            <div key={`${stock.ticker}-${i}`} className="flex items-center gap-2 text-sm">
              <span className="font-bold text-foreground">{stock.ticker}</span>
              <span className="text-muted-foreground">${stock.price.toFixed(2)}</span>
              <span className={cn(
                "flex items-center gap-0.5 font-medium",
                isGain ? "text-gain" : "text-loss"
              )}>
                {isGain ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {isGain ? '+' : ''}{stock.changePercent.toFixed(2)}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StockTicker;
