import { useState } from 'react';
import { useParams, Navigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile, useUpdateCashBalance } from '@/hooks/useProfile';
import { useHoldings, useUpsertHolding, useDeleteHolding } from '@/hooks/useHoldings';
import { useAddTransaction } from '@/hooks/useTransactions';
import { useWatchlist, useAddToWatchlist, useRemoveFromWatchlist } from '@/hooks/useWatchlist';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, TrendingUp, TrendingDown, Star, StarOff, Minus, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

// Mock stock data
const stocksData: Record<string, {
  ticker: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  volume: string;
  marketCap: string;
  sector: string;
}> = {
  'AAPL': { ticker: 'AAPL', name: 'Apple Inc.', price: 178.50, change: 2.30, changePercent: 1.30, high: 180.20, low: 175.80, volume: '45.2M', marketCap: '2.78T', sector: 'Technology' },
  'MSFT': { ticker: 'MSFT', name: 'Microsoft Corporation', price: 378.91, change: -1.25, changePercent: -0.33, high: 382.50, low: 376.20, volume: '22.1M', marketCap: '2.81T', sector: 'Technology' },
  'GOOGL': { ticker: 'GOOGL', name: 'Alphabet Inc.', price: 141.80, change: 3.45, changePercent: 2.49, high: 143.50, low: 138.20, volume: '28.5M', marketCap: '1.78T', sector: 'Technology' },
  'AMZN': { ticker: 'AMZN', name: 'Amazon.com Inc.', price: 178.25, change: 1.80, changePercent: 1.02, high: 180.00, low: 175.50, volume: '35.8M', marketCap: '1.85T', sector: 'Consumer' },
  'TSLA': { ticker: 'TSLA', name: 'Tesla Inc.', price: 248.50, change: -5.20, changePercent: -2.05, high: 255.00, low: 245.30, volume: '62.3M', marketCap: '790B', sector: 'Automotive' },
  'NVDA': { ticker: 'NVDA', name: 'NVIDIA Corporation', price: 875.30, change: 15.60, changePercent: 1.81, high: 880.00, low: 860.50, volume: '38.9M', marketCap: '2.16T', sector: 'Technology' },
  'META': { ticker: 'META', name: 'Meta Platforms Inc.', price: 505.75, change: 8.90, changePercent: 1.79, high: 510.00, low: 495.20, volume: '15.2M', marketCap: '1.29T', sector: 'Technology' },
  'BRK.B': { ticker: 'BRK.B', name: 'Berkshire Hathaway', price: 408.50, change: 2.10, changePercent: 0.52, high: 412.00, low: 405.30, volume: '3.2M', marketCap: '885B', sector: 'Financial' },
  'JPM': { ticker: 'JPM', name: 'JPMorgan Chase & Co.', price: 195.20, change: -0.85, changePercent: -0.43, high: 198.50, low: 193.80, volume: '8.5M', marketCap: '565B', sector: 'Financial' },
  'V': { ticker: 'V', name: 'Visa Inc.', price: 275.40, change: 1.25, changePercent: 0.46, high: 278.00, low: 272.50, volume: '5.8M', marketCap: '565B', sector: 'Financial' },
  'WMT': { ticker: 'WMT', name: 'Walmart Inc.', price: 162.30, change: 0.95, changePercent: 0.59, high: 164.00, low: 160.50, volume: '6.2M', marketCap: '437B', sector: 'Consumer' },
  'DIS': { ticker: 'DIS', name: 'The Walt Disney Company', price: 112.50, change: -2.10, changePercent: -1.83, high: 116.00, low: 111.20, volume: '12.5M', marketCap: '206B', sector: 'Entertainment' },
};

// Mock chart data
const generateChartData = (basePrice: number) => {
  const data = [];
  let price = basePrice * 0.95;
  for (let i = 30; i >= 0; i--) {
    price = price + (Math.random() - 0.48) * (basePrice * 0.02);
    data.push({
      date: `Day ${30 - i}`,
      price: Math.round(price * 100) / 100,
    });
  }
  return data;
};

const StockDetail = () => {
  const { ticker } = useParams<{ ticker: string }>();
  const { user, loading: authLoading } = useAuth();
  const { data: profile } = useProfile();
  const { data: holdings } = useHoldings();
  const { data: watchlist } = useWatchlist();
  const updateCashBalance = useUpdateCashBalance();
  const upsertHolding = useUpsertHolding();
  const deleteHolding = useDeleteHolding();
  const addTransaction = useAddTransaction();
  const addToWatchlist = useAddToWatchlist();
  const removeFromWatchlist = useRemoveFromWatchlist();

  const [quantity, setQuantity] = useState(1);
  const [tradeType, setTradeType] = useState<'buy' | 'sell'>('buy');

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

  const stock = ticker ? stocksData[ticker.toUpperCase()] : null;

  if (!stock) {
    return (
      <AppLayout>
        <div className="text-center py-20">
          <p className="text-2xl font-bold mb-4">Stock not found</p>
          <Link to="/stocks">
            <Button className="gradient-primary">Back to Stocks</Button>
          </Link>
        </div>
      </AppLayout>
    );
  }

  const chartData = generateChartData(stock.price);
  const isGain = stock.change >= 0;
  const cashBalance = profile ? Number(profile.cash_balance) : 0;
  const currentHolding = holdings?.find(h => h.ticker === stock.ticker);
  const isInWatchlist = watchlist?.some(w => w.ticker === stock.ticker);
  const totalCost = stock.price * quantity;
  const maxBuyQuantity = Math.floor(cashBalance / stock.price);
  const maxSellQuantity = currentHolding?.quantity || 0;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatPercent = (percent: number) => {
    return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`;
  };

  const handleTrade = async () => {
    if (tradeType === 'buy') {
      if (totalCost > cashBalance) {
        toast.error('Insufficient funds!');
        return;
      }

      try {
        const newBalance = cashBalance - totalCost;
        const newQuantity = (currentHolding?.quantity || 0) + quantity;
        const newAverageCost = currentHolding
          ? ((Number(currentHolding.average_cost) * currentHolding.quantity) + totalCost) / newQuantity
          : stock.price;

        await updateCashBalance.mutateAsync(newBalance);
        await upsertHolding.mutateAsync({
          ticker: stock.ticker,
          company_name: stock.name,
          quantity: newQuantity,
          average_cost: newAverageCost,
        });
        await addTransaction.mutateAsync({
          ticker: stock.ticker,
          company_name: stock.name,
          transaction_type: 'BUY',
          quantity,
          price_per_share: stock.price,
          total_amount: totalCost,
        });

        toast.success(`Bought ${quantity} shares of ${stock.ticker}! 🎉`);
        setQuantity(1);
      } catch (error) {
        toast.error('Transaction failed. Please try again.');
      }
    } else {
      if (quantity > maxSellQuantity) {
        toast.error("You don't have enough shares!");
        return;
      }

      try {
        const newBalance = cashBalance + totalCost;
        const newQuantity = (currentHolding?.quantity || 0) - quantity;

        await updateCashBalance.mutateAsync(newBalance);
        
        if (newQuantity === 0) {
          await deleteHolding.mutateAsync(stock.ticker);
        } else {
          await upsertHolding.mutateAsync({
            ticker: stock.ticker,
            company_name: stock.name,
            quantity: newQuantity,
            average_cost: currentHolding?.average_cost || stock.price,
          });
        }

        await addTransaction.mutateAsync({
          ticker: stock.ticker,
          company_name: stock.name,
          transaction_type: 'SELL',
          quantity,
          price_per_share: stock.price,
          total_amount: totalCost,
        });

        toast.success(`Sold ${quantity} shares of ${stock.ticker}! 💰`);
        setQuantity(1);
      } catch (error) {
        toast.error('Transaction failed. Please try again.');
      }
    }
  };

  const handleWatchlist = async () => {
    try {
      if (isInWatchlist) {
        await removeFromWatchlist.mutateAsync(stock.ticker);
        toast.success(`Removed ${stock.ticker} from watchlist`);
      } else {
        await addToWatchlist.mutateAsync({ ticker: stock.ticker, company_name: stock.name });
        toast.success(`Added ${stock.ticker} to watchlist ⭐`);
      }
    } catch (error) {
      toast.error('Failed to update watchlist');
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Back Button */}
        <Link to="/stocks" className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Stocks
        </Link>

        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className={cn(
              'w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-xl',
              isGain ? 'bg-gain/20 text-gain' : 'bg-loss/20 text-loss'
            )}>
              {stock.ticker.slice(0, 2)}
            </div>
            <div>
              <h1 className="text-3xl font-bold">{stock.ticker}</h1>
              <p className="text-lg text-muted-foreground">{stock.name}</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="lg"
            onClick={handleWatchlist}
            className={cn(isInWatchlist && 'bg-yellow/10 border-yellow text-yellow')}
          >
            {isInWatchlist ? (
              <>
                <StarOff className="w-5 h-5 mr-2" />
                Remove from Watchlist
              </>
            ) : (
              <>
                <Star className="w-5 h-5 mr-2" />
                Add to Watchlist
              </>
            )}
          </Button>
        </div>

        {/* Price */}
        <div>
          <p className="text-4xl font-bold">{formatCurrency(stock.price)}</p>
          <p className={cn(
            'text-lg flex items-center gap-2 mt-1',
            isGain ? 'text-gain' : 'text-loss'
          )}>
            {isGain ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
            {formatCurrency(Math.abs(stock.change))} ({formatPercent(stock.changePercent)}) today
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Chart */}
          <div className="lg:col-span-2">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>Price History (30 Days)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <XAxis dataKey="date" hide />
                      <YAxis domain={['auto', 'auto']} hide />
                      <Tooltip
                        formatter={(value: number) => [formatCurrency(value), 'Price']}
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="price"
                        stroke={isGain ? 'hsl(var(--gain))' : 'hsl(var(--loss))'}
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Day High</p>
                  <p className="text-lg font-bold">{formatCurrency(stock.high)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Day Low</p>
                  <p className="text-lg font-bold">{formatCurrency(stock.low)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Volume</p>
                  <p className="text-lg font-bold">{stock.volume}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Market Cap</p>
                  <p className="text-lg font-bold">{stock.marketCap}</p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Trade Panel */}
          <div>
            <Card className="shadow-lg sticky top-8">
              <CardHeader>
                <CardTitle>Trade {stock.ticker}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Current Holdings */}
                {currentHolding && (
                  <div className="bg-secondary/50 rounded-xl p-4">
                    <p className="text-sm text-muted-foreground">Your Holdings</p>
                    <p className="text-xl font-bold">{currentHolding.quantity} shares</p>
                    <p className="text-sm text-muted-foreground">
                      Avg. cost: {formatCurrency(Number(currentHolding.average_cost))}
                    </p>
                  </div>
                )}

                {/* Buy/Sell Tabs */}
                <Tabs value={tradeType} onValueChange={(v) => setTradeType(v as 'buy' | 'sell')}>
                  <TabsList className="w-full">
                    <TabsTrigger value="buy" className="flex-1 data-[state=active]:bg-gain data-[state=active]:text-gain-foreground">
                      Buy
                    </TabsTrigger>
                    <TabsTrigger value="sell" className="flex-1 data-[state=active]:bg-loss data-[state=active]:text-loss-foreground">
                      Sell
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="buy" className="space-y-4 mt-4">
                    <div>
                      <label className="text-sm text-muted-foreground mb-2 block">Quantity</label>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        >
                          <Minus className="w-4 h-4" />
                        </Button>
                        <Input
                          type="number"
                          min={1}
                          max={maxBuyQuantity}
                          value={quantity}
                          onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                          className="text-center text-lg font-bold"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setQuantity(Math.min(maxBuyQuantity, quantity + 1))}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                      <p className="text-sm text-muted-foreground mt-2">
                        Max: {maxBuyQuantity} shares
                      </p>
                    </div>

                    <div className="bg-secondary/50 rounded-xl p-4">
                      <div className="flex justify-between mb-2">
                        <span className="text-muted-foreground">Price per share</span>
                        <span>{formatCurrency(stock.price)}</span>
                      </div>
                      <div className="flex justify-between text-lg font-bold">
                        <span>Total Cost</span>
                        <span className="text-loss">{formatCurrency(totalCost)}</span>
                      </div>
                    </div>

                    <Button
                      className="w-full h-12 text-lg bg-gain hover:bg-gain/90"
                      onClick={handleTrade}
                      disabled={quantity < 1 || totalCost > cashBalance}
                    >
                      Buy {quantity} Share{quantity !== 1 ? 's' : ''}
                    </Button>
                  </TabsContent>

                  <TabsContent value="sell" className="space-y-4 mt-4">
                    {maxSellQuantity === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>You don't own any shares of {stock.ticker}</p>
                      </div>
                    ) : (
                      <>
                        <div>
                          <label className="text-sm text-muted-foreground mb-2 block">Quantity</label>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => setQuantity(Math.max(1, quantity - 1))}
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                            <Input
                              type="number"
                              min={1}
                              max={maxSellQuantity}
                              value={quantity}
                              onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                              className="text-center text-lg font-bold"
                            />
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => setQuantity(Math.min(maxSellQuantity, quantity + 1))}
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                          <p className="text-sm text-muted-foreground mt-2">
                            Max: {maxSellQuantity} shares
                          </p>
                        </div>

                        <div className="bg-secondary/50 rounded-xl p-4">
                          <div className="flex justify-between mb-2">
                            <span className="text-muted-foreground">Price per share</span>
                            <span>{formatCurrency(stock.price)}</span>
                          </div>
                          <div className="flex justify-between text-lg font-bold">
                            <span>Total Proceeds</span>
                            <span className="text-gain">{formatCurrency(totalCost)}</span>
                          </div>
                        </div>

                        <Button
                          className="w-full h-12 text-lg bg-loss hover:bg-loss/90"
                          onClick={handleTrade}
                          disabled={quantity < 1 || quantity > maxSellQuantity}
                        >
                          Sell {quantity} Share{quantity !== 1 ? 's' : ''}
                        </Button>
                      </>
                    )}
                  </TabsContent>
                </Tabs>

                {/* Cash Balance */}
                <div className="text-center text-sm text-muted-foreground">
                  Available cash: <span className="font-semibold text-foreground">{formatCurrency(cashBalance)}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default StockDetail;
