import { useAuth } from '@/contexts/AuthContext';
import { useWatchlist, useRemoveFromWatchlist } from '@/hooks/useWatchlist';
import { Navigate, Link } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TrendingUp, TrendingDown, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// Mock current prices (will be replaced with real API)
const stockData: Record<string, { price: number; change: number; changePercent: number }> = {
  'AAPL': { price: 178.50, change: 2.30, changePercent: 1.30 },
  'MSFT': { price: 378.91, change: -1.25, changePercent: -0.33 },
  'GOOGL': { price: 141.80, change: 3.45, changePercent: 2.49 },
  'AMZN': { price: 178.25, change: 1.80, changePercent: 1.02 },
  'TSLA': { price: 248.50, change: -5.20, changePercent: -2.05 },
  'NVDA': { price: 875.30, change: 15.60, changePercent: 1.81 },
  'META': { price: 505.75, change: 8.90, changePercent: 1.79 },
  'BRK.B': { price: 408.50, change: 2.10, changePercent: 0.52 },
  'JPM': { price: 195.20, change: -0.85, changePercent: -0.43 },
  'V': { price: 275.40, change: 1.25, changePercent: 0.46 },
  'WMT': { price: 162.30, change: 0.95, changePercent: 0.59 },
  'DIS': { price: 112.50, change: -2.10, changePercent: -1.83 },
};

const Watchlist = () => {
  const { user, loading: authLoading } = useAuth();
  const { data: watchlist, isLoading: watchlistLoading } = useWatchlist();
  const removeFromWatchlist = useRemoveFromWatchlist();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatPercent = (percent: number) => {
    return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`;
  };

  const handleRemove = async (ticker: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await removeFromWatchlist.mutateAsync(ticker);
      toast.success(`Removed ${ticker} from watchlist`);
    } catch (error) {
      toast.error('Failed to remove from watchlist');
    }
  };

  if (watchlistLoading) {
    return (
      <AppLayout>
        <div className="space-y-8">
          <div>
            <h1 className="text-3xl font-bold">My Watchlist ⭐</h1>
            <p className="text-muted-foreground">Stocks you're keeping an eye on</p>
          </div>
          <div className="grid gap-4">
            {[1, 2, 3].map(i => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="flex justify-between">
                    <div className="h-6 w-32 bg-muted rounded" />
                    <div className="h-6 w-24 bg-muted rounded" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">My Watchlist ⭐</h1>
          <p className="text-muted-foreground">Stocks you're keeping an eye on</p>
        </div>

        {watchlist?.length === 0 ? (
          <Card className="shadow-lg">
            <CardContent className="py-16 text-center">
              <div className="w-20 h-20 mx-auto bg-yellow/20 rounded-full flex items-center justify-center mb-6">
                <Star className="w-10 h-10 text-yellow" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Your watchlist is empty</h2>
              <p className="text-muted-foreground mb-6">Add stocks to your watchlist to track their prices!</p>
              <Link to="/stocks">
                <Button className="gradient-primary" size="lg">
                  Discover Stocks
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Watching ({watchlist?.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {watchlist?.map(item => {
                  const data = stockData[item.ticker] || { price: 0, change: 0, changePercent: 0 };
                  const isGain = data.change >= 0;

                  return (
                    <Link
                      key={item.id}
                      to={`/stocks/${item.ticker}`}
                      className="flex items-center justify-between p-4 bg-secondary/30 hover:bg-secondary/50 rounded-xl transition-all duration-200 group"
                    >
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          'w-12 h-12 rounded-xl flex items-center justify-center font-bold',
                          isGain ? 'bg-gain/20 text-gain' : 'bg-loss/20 text-loss'
                        )}>
                          {item.ticker.slice(0, 2)}
                        </div>
                        <div>
                          <p className="font-bold text-lg group-hover:text-primary transition-colors">
                            {item.ticker}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {item.company_name}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-bold text-lg">{formatCurrency(data.price)}</p>
                          <p className={cn(
                            'text-sm flex items-center justify-end gap-1',
                            isGain ? 'text-gain' : 'text-loss'
                          )}>
                            {isGain ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            {formatPercent(data.changePercent)}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={(e) => handleRemove(item.ticker, e)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
};

export default Watchlist;
