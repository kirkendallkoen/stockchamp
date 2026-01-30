import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import PortfolioSummary from '@/components/dashboard/PortfolioSummary';
import PopularStocks from '@/components/dashboard/PopularStocks';
import RecentTransactions from '@/components/dashboard/RecentTransactions';
import { Sparkles, RefreshCw } from 'lucide-react';
import { getAllStocks } from '@/data/stocks';
import { usePriceSimulation } from '@/hooks/usePriceSimulation';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const Dashboard = () => {
  const { user, loading } = useAuth();
  const { prices, lastUpdate, refreshPrices } = usePriceSimulation({ interval: 5000 });

  // Get popular stocks with live prices
  const popularStocks = getAllStocks().slice(0, 8).map(s => ({
    ticker: s.ticker,
    name: s.name,
    price: prices[s.ticker] || s.price,
    change: s.change,
    changePercent: s.changePercent,
  }));

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 gradient-primary rounded-2xl flex items-center justify-center shadow-lg animate-pulse-glow">
              <Sparkles className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Welcome back, Trader! 👋</h1>
              <p className="text-muted-foreground">Here's your portfolio overview</p>
            </div>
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
              <RefreshCw className={cn("h-4 w-4")} />
            </Button>
          </div>
        </div>

        {/* Portfolio Summary */}
        <PortfolioSummary stockPrices={prices} />

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <PopularStocks stocks={popularStocks} loading={false} />
          <RecentTransactions />
        </div>
      </div>
    </AppLayout>
  );
};

export default Dashboard;
