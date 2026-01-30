import { getAllStocks } from '@/data/stocks';
import { usePriceSimulation } from '@/hooks/usePriceSimulation';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const StockTicker = () => {
  const { prices } = usePriceSimulation({ interval: 3000 });
  const stocks = getAllStocks().slice(0, 20);

  return (
    <div className="w-full overflow-hidden bg-card/80 backdrop-blur-sm border-b border-border py-2">
      <div className="animate-ticker flex gap-8 whitespace-nowrap">
        {[...stocks, ...stocks].map((stock, i) => {
          const currentPrice = prices[stock.ticker] || stock.price;
          const isGain = stock.changePercent >= 0;
          
          return (
            <div key={`${stock.ticker}-${i}`} className="flex items-center gap-2 text-sm">
              <span className="font-bold text-foreground">{stock.ticker}</span>
              <span className="text-muted-foreground">${currentPrice.toFixed(2)}</span>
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
