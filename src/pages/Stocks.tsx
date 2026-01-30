import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate, Link } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Search, TrendingUp, TrendingDown, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

// Mock stocks data (will be replaced with real API)
const allStocks = [
  { ticker: 'AAPL', name: 'Apple Inc.', price: 178.50, change: 2.30, changePercent: 1.30, sector: 'Technology' },
  { ticker: 'MSFT', name: 'Microsoft Corporation', price: 378.91, change: -1.25, changePercent: -0.33, sector: 'Technology' },
  { ticker: 'GOOGL', name: 'Alphabet Inc.', price: 141.80, change: 3.45, changePercent: 2.49, sector: 'Technology' },
  { ticker: 'AMZN', name: 'Amazon.com Inc.', price: 178.25, change: 1.80, changePercent: 1.02, sector: 'Consumer' },
  { ticker: 'TSLA', name: 'Tesla Inc.', price: 248.50, change: -5.20, changePercent: -2.05, sector: 'Automotive' },
  { ticker: 'NVDA', name: 'NVIDIA Corporation', price: 875.30, change: 15.60, changePercent: 1.81, sector: 'Technology' },
  { ticker: 'META', name: 'Meta Platforms Inc.', price: 505.75, change: 8.90, changePercent: 1.79, sector: 'Technology' },
  { ticker: 'BRK.B', name: 'Berkshire Hathaway', price: 408.50, change: 2.10, changePercent: 0.52, sector: 'Financial' },
  { ticker: 'JPM', name: 'JPMorgan Chase & Co.', price: 195.20, change: -0.85, changePercent: -0.43, sector: 'Financial' },
  { ticker: 'V', name: 'Visa Inc.', price: 275.40, change: 1.25, changePercent: 0.46, sector: 'Financial' },
  { ticker: 'WMT', name: 'Walmart Inc.', price: 162.30, change: 0.95, changePercent: 0.59, sector: 'Consumer' },
  { ticker: 'DIS', name: 'The Walt Disney Company', price: 112.50, change: -2.10, changePercent: -1.83, sector: 'Entertainment' },
];

const Stocks = () => {
  const { user, loading } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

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

  const filteredStocks = allStocks.filter(
    stock =>
      stock.ticker.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stock.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatPercent = (percent: number) => {
    return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`;
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Discover Stocks 🔍</h1>
          <p className="text-muted-foreground">Find your next investment opportunity</p>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search by ticker or company name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12"
          />
        </div>

        {/* Stocks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStocks.map((stock) => {
            const isGain = stock.change >= 0;
            return (
              <Link key={stock.ticker} to={`/stocks/${stock.ticker}`}>
                <Card className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1 cursor-pointer group">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            'w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm',
                            isGain ? 'bg-gain/20 text-gain' : 'bg-loss/20 text-loss'
                          )}>
                            {stock.ticker.slice(0, 2)}
                          </div>
                          <div>
                            <p className="font-bold text-lg group-hover:text-primary transition-colors">
                              {stock.ticker}
                            </p>
                            <p className="text-sm text-muted-foreground truncate max-w-[180px]">
                              {stock.name}
                            </p>
                          </div>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-yellow">
                        <Star className="w-5 h-5" />
                      </Button>
                    </div>

                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-2xl font-bold">{formatCurrency(stock.price)}</p>
                        <p className={cn(
                          'text-sm flex items-center gap-1 mt-1',
                          isGain ? 'text-gain' : 'text-loss'
                        )}>
                          {isGain ? (
                            <TrendingUp className="w-4 h-4" />
                          ) : (
                            <TrendingDown className="w-4 h-4" />
                          )}
                          {formatCurrency(Math.abs(stock.change))} ({formatPercent(stock.changePercent)})
                        </p>
                      </div>
                      <span className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded-full">
                        {stock.sector}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        {filteredStocks.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-lg">No stocks found matching "{searchQuery}"</p>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default Stocks;
