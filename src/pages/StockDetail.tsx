import { useState } from 'react';
import { useParams, Navigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/hooks/useProfile';
import { useTrade } from '@/hooks/useTrade';
import { useHoldings } from '@/hooks/useHoldings';
import { useWatchlist, useAddToWatchlist, useRemoveFromWatchlist } from '@/hooks/useWatchlist';
import AppLayout from '@/components/layout/AppLayout';
import CompanyNews from '@/components/news/CompanyNews';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, TrendingUp, TrendingDown, Star, StarOff, Minus, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { stocksData, formatVolume } from '@/data/stocks';
import { useStockQuote, useStockHistory } from '@/hooks/useStockApi';

const StockDetail = () => {
  const { ticker } = useParams<{ ticker: string }>();
  const { user, loading: authLoading } = useAuth();
  const { data: profile } = useProfile();
  const { data: holdings } = useHoldings();
  const { data: watchlist } = useWatchlist();
  const { data: liveQuote, isError: quoteUnavailable } = useStockQuote(ticker);
  const { data: history } = useStockHistory(ticker, '1M');
  const trade = useTrade();
  const addToWatchlist = useAddToWatchlist();
  const removeFromWatchlist = useRemoveFromWatchlist();

  const [quantity, setQuantity] = useState(1);
  const [dollarAmount, setDollarAmount] = useState(100);
  const [tradeMode, setTradeMode] = useState<'shares' | 'dollars'>('dollars');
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

  const baseStock = ticker ? stocksData[ticker.toUpperCase()] : undefined;
  const stock = baseStock
    ? liveQuote
      ? {
          ...baseStock,
          price: liveQuote.price,
          change: liveQuote.change,
          changePercent: liveQuote.changePercent,
          high: liveQuote.high ?? baseStock.high,
          low: liveQuote.low ?? baseStock.low,
          volume:
            liveQuote.volume !== undefined
              ? formatVolume(liveQuote.volume)
              : baseStock.volume,
        }
      : baseStock
    : undefined;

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

  const chartData = (history?.bars ?? []).map(bar => ({
    date: new Date(bar.date).toLocaleDateString(),
    price: bar.price,
  }));
  const isGain = stock.change >= 0;
  const cashBalance = profile ? Number(profile.cash_balance) : 0;
  const currentHolding = holdings?.find(h => h.ticker === stock.ticker);
  const isInWatchlist = watchlist?.some(w => w.ticker === stock.ticker);
  const totalCost = stock.price * quantity;
  const maxBuyQuantity = Math.floor(cashBalance / stock.price);
  const maxSellQuantity = currentHolding?.quantity || 0;
  const buyShares = tradeMode === 'dollars' ? Math.floor(dollarAmount / stock.price) : quantity;
  const buyCost = Math.round(buyShares * stock.price * 100) / 100;
  const sellShares = tradeMode === 'dollars' ? Math.floor(dollarAmount / stock.price) : quantity;
  const sellProceeds = sellShares * stock.price;
  const maxSellDollars = maxSellQuantity * stock.price;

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
    if (trade.isPending || !liveQuote || quoteUnavailable || !profile) return;
    const side = tradeType === 'buy' ? 'BUY' : 'SELL';
    const shares = side === 'BUY' ? buyShares : sellShares;
    if (shares < 1) { toast.error(tradeMode === 'dollars' ? 'That amount buys less than one share!' : 'Enter at least 1 share!'); return; }
    if (side === 'BUY' && buyCost > cashBalance) { toast.error('Not enough virtual cash. Reduce the order size.'); return; }
    if (side === 'SELL' && shares > maxSellQuantity) { toast.error("You don't have enough shares!"); return; }
    try {
      const r = await trade.mutateAsync({ action: 'stock', ticker: stock.ticker, company: stock.name, qty: shares, side });
      toast.success(`${side === 'BUY' ? 'Bought' : 'Sold'} ${shares} shares of ${stock.ticker} at $${r.price?.toFixed(2)}`);
      setQuantity(1);
      setDollarAmount(100);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Transaction failed. Please try again.');
    }
  };

  const handleWatchlist = async () => {
    try {
      if (isInWatchlist) {
        await removeFromWatchlist.mutateAsync(stock.ticker);
        toast.success(`Removed ${stock.ticker} from watchlist`);
      } else {
        await addToWatchlist.mutateAsync({ ticker: stock.ticker, company_name: stock.name });
        toast.success(`Added ${stock.ticker} to watchlist`);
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
              'w-16 h-16 rounded-md flex items-center justify-center font-bold text-xl',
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
            <Card>
              <CardHeader>
                <CardTitle>Price History (30 Days)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  {chartData.length > 1 ? (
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
                  ) : (
                    <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                      Loading price history...
                    </div>
                  )}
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

            <CompanyNews ticker={stock.ticker} />
          </div>

          {/* Trade Panel */}
          <div>
            <Card className="sticky top-8">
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
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant={tradeMode === 'dollars' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setTradeMode('dollars')}
                      >
                        $ Amount
                      </Button>
                      <Button
                        variant={tradeMode === 'shares' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setTradeMode('shares')}
                      >
                        Shares
                      </Button>
                    </div>

                    {tradeMode === 'dollars' ? (
                      <div>
                        <label className="text-sm text-muted-foreground mb-2 block">Amount to spend</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">$</span>
                          <Input
                            type="number"
                            min={1}
                            max={cashBalance}
                            value={dollarAmount}
                            onChange={(e) => setDollarAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                            className="text-center text-lg font-bold pl-7"
                          />
                        </div>
                        <p className="text-sm text-muted-foreground mt-2">
                          ≈ {buyShares} share{buyShares !== 1 ? 's' : ''} · Max: {formatCurrency(cashBalance)}
                        </p>
                      </div>
                    ) : (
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
                    )}

                    <div className="bg-secondary/50 rounded-xl p-4">
                      <div className="flex justify-between mb-2">
                        <span className="text-muted-foreground">Price per share</span>
                        <span>{formatCurrency(stock.price)}</span>
                      </div>
                      <div className="flex justify-between text-lg font-bold">
                        <span>Estimated Cost</span>
                        <span className="text-loss">{formatCurrency(buyCost)}</span>
                      </div>
                    </div>

                    <Button
                      className="w-full h-12 text-lg bg-gain hover:bg-gain/90"
                      onClick={handleTrade}
                      disabled={buyShares < 1 || buyCost > cashBalance || trade.isPending || !liveQuote || quoteUnavailable || !profile}
                    >
                      Buy {buyShares} Share{buyShares !== 1 ? 's' : ''}
                    </Button>
                  </TabsContent>

                  <TabsContent value="sell" className="space-y-4 mt-4">
                    {maxSellQuantity === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>You don't own any shares of {stock.ticker}</p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            variant={tradeMode === 'dollars' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setTradeMode('dollars')}
                          >
                            $ Amount
                          </Button>
                          <Button
                            variant={tradeMode === 'shares' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setTradeMode('shares')}
                          >
                            Shares
                          </Button>
                        </div>

                        {tradeMode === 'dollars' ? (
                          <div>
                            <label className="text-sm text-muted-foreground mb-2 block">Amount to sell</label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">$</span>
                              <Input
                                type="number"
                                min={1}
                                max={maxSellDollars}
                                value={dollarAmount}
                                onChange={(e) => setDollarAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                                className="text-center text-lg font-bold pl-7"
                              />
                            </div>
                            <p className="text-sm text-muted-foreground mt-2">
                              ≈ {sellShares} share{sellShares !== 1 ? 's' : ''} · Max: {formatCurrency(maxSellDollars)}
                            </p>
                          </div>
                        ) : (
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
                        )}

                        <div className="bg-secondary/50 rounded-xl p-4">
                          <div className="flex justify-between mb-2">
                            <span className="text-muted-foreground">Price per share</span>
                            <span>{formatCurrency(stock.price)}</span>
                          </div>
                          <div className="flex justify-between text-lg font-bold">
                            <span>Total Proceeds</span>
                            <span className="text-gain">{formatCurrency(sellProceeds)}</span>
                          </div>
                        </div>

                        <Button
                          className="w-full h-12 text-lg bg-loss hover:bg-loss/90"
                          onClick={handleTrade}
                          disabled={sellShares < 1 || sellShares > maxSellQuantity || trade.isPending || !liveQuote || quoteUnavailable || !profile}
                        >
                          Sell {sellShares} Share{sellShares !== 1 ? 's' : ''}
                        </Button>
                      </>
                    )}
                  </TabsContent>
                </Tabs>
                <p className="text-xs text-muted-foreground" role="status">
                  {!liveQuote || quoteUnavailable ? 'Live price unavailable. Please wait before trading.'
                    : tradeType === 'buy' && buyCost > cashBalance ? 'Not enough virtual cash. Reduce the order size.'
                    : 'Final cost uses the latest price when the order is placed.'}
                </p>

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
