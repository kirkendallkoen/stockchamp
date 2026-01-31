import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import PortfolioSummary from '@/components/dashboard/PortfolioSummary';
import PopularStocks from '@/components/dashboard/PopularStocks';
import RecentTransactions from '@/components/dashboard/RecentTransactions';
import { Sparkles, RefreshCw, Rocket, TrendingUp, Zap } from 'lucide-react';
import { getAllStocks } from '@/data/stocks';
import { usePriceSimulation } from '@/hooks/usePriceSimulation';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import GlassCard from '@/components/decorations/GlassCard';
import LiveIndicator from '@/components/decorations/LiveIndicator';
import { useProfile } from '@/hooks/useProfile';

const Dashboard = () => {
  const { user, loading } = useAuth();
  const { prices, lastUpdate, refreshPrices } = usePriceSimulation({ interval: 5000 });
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
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="relative">
              <div className="w-12 h-12 sm:w-14 sm:h-14 gradient-primary rounded-xl sm:rounded-2xl flex items-center justify-center shadow-lg shadow-primary/30 animate-pulse-glow">
                <Rocket className="w-6 h-6 sm:w-7 sm:h-7 text-primary-foreground" />
              </div>
              <div className="absolute -top-1 -right-1 w-3.5 h-3.5 sm:w-4 sm:h-4 bg-yellow rounded-full flex items-center justify-center animate-bounce">
                <Zap className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-foreground" />
              </div>
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold">
                Welcome back, <span className="gradient-text">{firstName}</span>! 🚀
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground flex items-center gap-2">
                <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gain" />
                Here's your portfolio overview
              </p>
            </div>
          </div>
          <GlassCard className="hidden sm:flex items-center gap-3 px-4 py-2">
            <LiveIndicator label="MARKET OPEN" />
            <div className="w-px h-6 bg-border" />
            <span className="text-xs text-muted-foreground">
              {lastUpdate.toLocaleTimeString()}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={refreshPrices}
              className="h-8 w-8 hover:bg-primary/10"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </GlassCard>
        </div>

        {/* Quick Stats - Stack on mobile, grid on larger screens */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:gap-4">
          <GlassCard gradient="primary" className="p-2 sm:p-4">
            <div className="flex flex-col sm:flex-row items-center sm:items-center gap-1 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-[10px] sm:text-sm text-muted-foreground">Trades</p>
                <p className="text-sm sm:text-xl font-bold">Active</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard gradient="gain" className="p-2 sm:p-4">
            <div className="flex flex-col sm:flex-row items-center sm:items-center gap-1 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-gain/20 flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-gain" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-[10px] sm:text-sm text-muted-foreground">Market</p>
                <p className="text-sm sm:text-xl font-bold text-gain">Bullish</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard gradient="fun" className="p-2 sm:p-4">
            <div className="flex flex-col sm:flex-row items-center sm:items-center gap-1 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-pink/20 flex items-center justify-center flex-shrink-0">
                <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-pink" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-[10px] sm:text-sm text-muted-foreground">Status</p>
                <p className="text-sm sm:text-xl font-bold">Live</p>
              </div>
            </div>
          </GlassCard>
        </div>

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
