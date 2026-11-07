import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import PortfolioSummary from '@/components/dashboard/PortfolioSummary';
import PopularStocks from '@/components/dashboard/PopularStocks';
import RecentTransactions from '@/components/dashboard/RecentTransactions';
import { RefreshCw } from 'lucide-react';
import { getAllStocks } from '@/data/stocks';
import { useLivePrices } from '@/hooks/useStockApi';
import { Button } from '@/components/ui/button';
import LiveIndicator from '@/components/decorations/LiveIndicator';
import { useProfile } from '@/hooks/useProfile';
import TopPerformers from '@/components/dashboard/TopPerformers';
import MarketSession from '@/components/dashboard/MarketSession';

const Dashboard = () => {
  const { user, loading } = useAuth();
  const { prices, quotes, lastUpdate, refreshPrices, isLoading: pricesLoading } = useLivePrices();
  const { data: profile } = useProfile();
  
  // Get user's first name
  const firstName = profile?.username || 'Trader';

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
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 relative">
            <div className="absolute inset-0 rounded-full border-4 border-primary/30 border-t-primary animate-spin" />
            <div className="absolute inset-2 rounded-full border-4 border-accent/30 border-b-accent animate-spin" style={{ animationDirection: 'reverse' }} />
          </div>
          <span className="text-muted-foreground animate-pulse">Loading your portfolio...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <AppLayout>
      <div className="space-y-6 lg:space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-2">Portfolio overview</p>
              <h1 className="text-2xl lg:text-3xl font-semibold break-words">
                Welcome back, <span className="text-primary">{firstName}</span>
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-center text-muted-foreground">
            <LiveIndicator />
            <div className="w-px h-6 bg-border" />
            <span className="text-xs text-muted-foreground">
              {lastUpdate.toLocaleTimeString()}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Refresh prices"
              title="Refresh prices"
              onClick={refreshPrices}
              className="h-8 w-8 hover:bg-primary/10"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <MarketSession />

        <TopPerformers quotes={quotes} loading={pricesLoading} />

        {/* Portfolio Summary */}
        <PortfolioSummary stockPrices={prices} />

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          <PopularStocks stocks={popularStocks} loading={false} />
          <RecentTransactions />
        </div>
      </div>
    </AppLayout>
  );
};

export default Dashboard;
