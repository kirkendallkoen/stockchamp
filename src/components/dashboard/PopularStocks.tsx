import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface Stock {
  ticker: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
}

interface PopularStocksProps {
  stocks: Stock[];
  loading?: boolean;
}

const PopularStocks = ({ stocks, loading }: PopularStocksProps) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatPercent = (percent: number) => {
    return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`;
  };

  if (loading) {
    return (
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Popular Stocks</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-secondary/50 rounded-xl animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-muted rounded-lg" />
                  <div>
                    <div className="h-4 w-16 bg-muted rounded" />
                    <div className="h-3 w-24 bg-muted rounded mt-1" />
                  </div>
                </div>
                <div className="text-right">
                  <div className="h-4 w-16 bg-muted rounded" />
                  <div className="h-3 w-12 bg-muted rounded mt-1" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Popular Stocks</span>
          <Link to="/stocks">
            <Button variant="ghost" size="sm" className="text-primary">
              View All <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {stocks.map((stock) => {
            const isGain = stock.change >= 0;
            return (
              <Link
                key={stock.ticker}
                to={`/stocks/${stock.ticker}`}
                className="flex items-center justify-between p-3 bg-secondary/30 hover:bg-secondary/50 rounded-xl transition-all duration-200 group"
              >
                <div className="flex items-center gap-3">
                  <div className={cn(
                    'w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm',
                    isGain ? 'bg-gain/20 text-gain' : 'bg-loss/20 text-loss'
                  )}>
                    {stock.ticker.slice(0, 2)}
                  </div>
                  <div>
                    <p className="font-semibold group-hover:text-primary transition-colors">
                      {stock.ticker}
                    </p>
                    <p className="text-sm text-muted-foreground truncate max-w-[150px]">
                      {stock.name}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatCurrency(stock.price)}</p>
                  <p className={cn(
                    'text-sm flex items-center justify-end gap-1',
                    isGain ? 'text-gain' : 'text-loss'
                  )}>
                    {isGain ? (
                      <TrendingUp className="w-3 h-3" />
                    ) : (
                      <TrendingDown className="w-3 h-3" />
                    )}
                    {formatPercent(stock.changePercent)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default PopularStocks;
