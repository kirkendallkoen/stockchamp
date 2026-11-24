import { useAuth } from '@/contexts/AuthContext';
import { useHoldings } from '@/hooks/useHoldings';
import { Navigate, Link } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TrendingUp, TrendingDown, Briefcase, ExternalLink, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLivePrices } from '@/hooks/useStockApi';
import { useAccountValue } from '@/hooks/useAccountValue';

const Portfolio = () => {
  const { user, loading: authLoading } = useAuth();
  const { data: holdings, isLoading: holdingsLoading } = useHoldings();
  const { prices, lastUpdate, refreshPrices } = useLivePrices();
  const account = useAccountValue();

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

  // Calculate portfolio stats
  const portfolioStats = holdings?.map(holding => {
    const currentPrice = prices[holding.ticker] || Number(holding.average_cost);
    const totalValue = currentPrice * holding.quantity;
    const totalCost = Number(holding.average_cost) * holding.quantity;
    const gainLoss = totalValue - totalCost;
    const gainLossPercent = ((currentPrice - Number(holding.average_cost)) / Number(holding.average_cost)) * 100;

    return {
      ...holding,
      currentPrice,
      totalValue,
      totalCost,
      gainLoss,
      gainLossPercent,
    };
  }) || [];

  const totalPortfolioValue = portfolioStats.reduce((sum, h) => sum + h.totalValue, 0);
  const totalPortfolioCost = portfolioStats.reduce((sum, h) => sum + h.totalCost, 0);
  const totalGainLoss = totalPortfolioValue - totalPortfolioCost;
  const totalGainLossPercent = totalPortfolioCost > 0 ? (totalGainLoss / totalPortfolioCost) * 100 : 0;

  if (holdingsLoading) {
    return (
      <AppLayout>
        <div className="space-y-8">
          <div>
            <h1 className="text-3xl font-bold">My Portfolio</h1>
            <p className="text-muted-foreground">Your stock holdings</p>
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My Portfolio</h1>
            <p className="text-muted-foreground">Your stock holdings</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              Updated: {lastUpdate.toLocaleTimeString()}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={refreshPrices}
              className="h-8 w-8"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-border py-4">
          {([
            ['Total Account Value', account.total], ['Cash', Number.isFinite(account.cash) ? account.cash : null],
            ['Stocks', account.ready ? account.stocks : null], ['Options (estimated)', account.ready ? account.options : null],
          ] as const).map(([label, amount]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-xl font-mono mt-1">{amount === null ? '—' : formatCurrency(amount)}</dd></div>)}
        </dl>

        {holdings?.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <div className="w-20 h-20 mx-auto bg-secondary rounded-full flex items-center justify-center mb-6">
                <Briefcase className="w-10 h-10 text-muted-foreground" />
              </div>
              <h2 className="text-2xl font-bold mb-2">No holdings yet</h2>
              <p className="text-muted-foreground mb-6">Start building your portfolio by buying some stocks!</p>
              <Link to="/stocks">
                <Button className="gradient-primary" size="lg">
                  Discover Stocks
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Summary Card */}
            <Card className="border-border">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Stock Holdings Value</p>
                    <p className="text-4xl font-bold">{formatCurrency(totalPortfolioValue)}</p>
                  </div>
                  <div className={cn(
                    'px-4 py-2 rounded-xl',
                    totalGainLoss >= 0 ? 'bg-gain/20' : 'bg-loss/20'
                  )}>
                    <p className={cn(
                      'text-2xl font-bold flex items-center gap-2',
                      totalGainLoss >= 0 ? 'text-gain' : 'text-loss'
                    )}>
                      {totalGainLoss >= 0 ? <TrendingUp className="w-6 h-6" /> : <TrendingDown className="w-6 h-6" />}
                      {formatCurrency(Math.abs(totalGainLoss))} ({formatPercent(totalGainLossPercent)})
                    </p>
                    <p className="text-sm text-muted-foreground">All time</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Holdings List */}
            <Card>
              <CardHeader>
                <CardTitle>Holdings ({holdings.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {portfolioStats.map(holding => {
                    const isGain = holding.gainLoss >= 0;
                    const allocationPercent = (holding.totalValue / totalPortfolioValue) * 100;

                    return (
                      <Link
                        key={holding.id}
                        to={`/stocks/${holding.ticker}`}
                        className="flex items-center justify-between p-4 bg-secondary/30 hover:bg-secondary/50 rounded-xl transition-all duration-200 group"
                      >
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            'w-12 h-12 rounded-xl flex items-center justify-center font-bold',
                            isGain ? 'bg-gain/20 text-gain' : 'bg-loss/20 text-loss'
                          )}>
                            {holding.ticker.slice(0, 2)}
                          </div>
                          <div>
                            <p className="font-bold text-lg group-hover:text-primary transition-colors flex items-center gap-2">
                              {holding.ticker}
                              <ExternalLink className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {holding.quantity} shares • Avg. {formatCurrency(Number(holding.average_cost))}
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="font-bold text-lg">{formatCurrency(holding.totalValue)}</p>
                          <p className={cn(
                            'text-sm flex items-center justify-end gap-1',
                            isGain ? 'text-gain' : 'text-loss'
                          )}>
                            {isGain ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            {formatCurrency(Math.abs(holding.gainLoss))} ({formatPercent(holding.gainLossPercent)})
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {allocationPercent.toFixed(1)}% of portfolio
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default Portfolio;
