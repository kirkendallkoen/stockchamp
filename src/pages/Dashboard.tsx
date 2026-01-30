import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import PortfolioSummary from '@/components/dashboard/PortfolioSummary';
import PopularStocks from '@/components/dashboard/PopularStocks';
import RecentTransactions from '@/components/dashboard/RecentTransactions';
import { Sparkles } from 'lucide-react';

// Mock popular stocks data (will be replaced with real API)
const mockStocks = [
  { ticker: 'AAPL', name: 'Apple Inc.', price: 178.50, change: 2.30, changePercent: 1.30 },
  { ticker: 'MSFT', name: 'Microsoft Corporation', price: 378.91, change: -1.25, changePercent: -0.33 },
  { ticker: 'GOOGL', name: 'Alphabet Inc.', price: 141.80, change: 3.45, changePercent: 2.49 },
  { ticker: 'AMZN', name: 'Amazon.com Inc.', price: 178.25, change: 1.80, changePercent: 1.02 },
  { ticker: 'TSLA', name: 'Tesla Inc.', price: 248.50, change: -5.20, changePercent: -2.05 },
  { ticker: 'NVDA', name: 'NVIDIA Corporation', price: 875.30, change: 15.60, changePercent: 1.81 },
];

const Dashboard = () => {
  const { user, loading } = useAuth();
  const [stockPrices, setStockPrices] = useState<Record<string, number>>({});
  const [stocksLoading, setStocksLoading] = useState(true);

  useEffect(() => {
    // Simulate loading stock prices
    const timer = setTimeout(() => {
      const prices: Record<string, number> = {};
      mockStocks.forEach(stock => {
        prices[stock.ticker] = stock.price;
      });
      setStockPrices(prices);
      setStocksLoading(false);
    }, 500);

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
          <PopularStocks stocks={mockStocks} loading={stocksLoading} />
          <RecentTransactions />
        </div>
      </div>
    </AppLayout>
  );
};

export default Dashboard;
