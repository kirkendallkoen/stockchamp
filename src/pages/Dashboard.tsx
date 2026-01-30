import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import PortfolioSummary from '@/components/dashboard/PortfolioSummary';
import PopularStocks from '@/components/dashboard/PopularStocks';
import RecentTransactions from '@/components/dashboard/RecentTransactions';
import { Sparkles } from 'lucide-react';
import { getAllStocks, getAllPrices } from '@/data/stocks';

// Get popular stocks for the dashboard
const popularStocks = getAllStocks().slice(0, 8).map(s => ({
  ticker: s.ticker,
  name: s.name,
  price: s.price,
  change: s.change,
  changePercent: s.changePercent,
}));

const Dashboard = () => {
  const { user, loading } = useAuth();
  const [stockPrices, setStockPrices] = useState<Record<string, number>>({});
  const [stocksLoading, setStocksLoading] = useState(true);

  useEffect(() => {
    // Load stock prices from centralized data
    const timer = setTimeout(() => {
      setStockPrices(getAllPrices());
      setStocksLoading(false);
    }, 300);

    return () => clearTimeout(timer);
  }, []);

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
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 gradient-primary rounded-2xl flex items-center justify-center shadow-lg animate-pulse-glow">
            <Sparkles className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Welcome back, Trader! 👋</h1>
            <p className="text-muted-foreground">Here's your portfolio overview</p>
          </div>
        </div>

        {/* Portfolio Summary */}
        <PortfolioSummary stockPrices={stockPrices} />

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <PopularStocks stocks={popularStocks} loading={stocksLoading} />
          <RecentTransactions />
        </div>
      </div>
    </AppLayout>
  );
};

export default Dashboard;
