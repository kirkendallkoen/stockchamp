import { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/hooks/useProfile';
import { useTrade } from '@/hooks/useTrade';
import { useOptions, Option } from '@/hooks/useOptions';
import { useHoldings } from '@/hooks/useHoldings';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Clock, DollarSign, Target, Calendar, ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { stocksData } from '@/data/stocks';
import { useLivePrices } from '@/hooks/useStockApi';
import { optionQuote } from '../../supabase/functions/trade/pricing';
import OptionsTutorial from '@/components/options/OptionsTutorial';
import { format, addDays, addWeeks, addMonths, isPast } from 'date-fns';

const Options = () => {
  const { user, loading: authLoading } = useAuth();
  const { data: profile } = useProfile();
  const { data: options, isLoading } = useOptions();
  const { data: holdings } = useHoldings();
  const trade = useTrade();

  const [selectedTicker, setSelectedTicker] = useState('AAPL');
  const [optionType, setOptionType] = useState<'CALL' | 'PUT'>('CALL');
  const [quantity, setQuantity] = useState(1);
  const [expirationPeriod, setExpirationPeriod] = useState('1w');
  const [strikeOffset, setStrikeOffset] = useState(0);

  // Real Alpaca prices keep option strikes and values honest
  const { quotes, isError: pricesUnavailable } = useLivePrices();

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

  const stock = stocksData[selectedTicker];
  const quote = quotes.find(q => q.ticker === selectedTicker);
  const cashBalance = profile ? Number(profile.cash_balance) : 0;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getExpirationDate = () => {
    const now = new Date();
    switch (expirationPeriod) {
      case '1d': return addDays(now, 1);
      case '3d': return addDays(now, 3);
      case '1w': return addWeeks(now, 1);
      case '2w': return addWeeks(now, 2);
      case '1m': return addMonths(now, 1);
      default: return addWeeks(now, 1);
    }
  };

  const calculatePremium = () => {
    if (!quote) return 0;
    return optionQuote(quote.price, quote.changePercent, optionType, strikeOffset, expirationPeriod).premium;
  };

  const calculateOptionValue = (option: Option) => {
    const stock = stocksData[option.ticker];
    if (!stock) return 0;

    const currentPrice = stock.price;
    const strikePrice = Number(option.strike_price);

    if (option.option_type === 'CALL') {
      // Call option: profit if current price > strike price
      return Math.max(0, (currentPrice - strikePrice) * option.quantity * 100);
    } else {
      // Put option: profit if current price < strike price
      return Math.max(0, (strikePrice - currentPrice) * option.quantity * 100);
    }
  };

  const strikePrice = quote ? quote.price * (1 + strikeOffset / 100) : 0;
  const premium = calculatePremium();
  const totalCost = Math.round(premium * quantity * 100 * 100) / 100; // Match the server's cent-rounded contract cost.

  const handleBuyOption = async () => {
    if (!stock || !quote || pricesUnavailable || !profile || trade.isPending) return;
    if (totalCost > cashBalance) {
      toast.error('Not enough virtual cash. Reduce the number of contracts.');
      return;
    }

    try {
      await trade.mutateAsync({ action: 'option_buy', ticker: stock.ticker, company: stock.name, type: optionType, strikeOffset, period: expirationPeriod, qty: quantity });
      toast.success(`Bought ${quantity} ${stock.ticker} ${optionType} option(s)!`);
      setQuantity(1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to buy option');
    }
  };

  const handleExerciseOption = async (option: Option) => {
    const stock = stocksData[option.ticker];
    if (!stock) return;

    const currentValue = calculateOptionValue(option);
    if (currentValue <= 0) {
      toast.error('This option is out of the money!');
      return;
    }

    try {
      // For calls, you'd buy shares at strike price
      // For puts, you'd sell shares at strike price
      // Simplified: just give user the profit value
      const r = await trade.mutateAsync({ action: 'option_exercise', id: option.id });
      toast.success(`Exercised option for ${formatCurrency(r.value ?? currentValue)} profit!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to exercise option');
    }
  };

  const handleSellOption = async (option: Option) => {
    const currentValue = calculateOptionValue(option);
    const timeRemaining = new Date(option.expiration_date).getTime() - Date.now();
    const timeValue = Math.max(0, (timeRemaining / (7 * 24 * 60 * 60 * 1000)) * Number(option.premium) * 0.3);
    const sellPrice = currentValue + timeValue * option.quantity * 100;

    try {
      const r = await trade.mutateAsync({ action: 'option_sell', id: option.id });
      toast.success(`Sold option for ${formatCurrency(r.value ?? sellPrice)}!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to sell option');
    }
  };

  const activeOptions = options?.filter(o => o.status === 'ACTIVE') || [];
  const closedOptions = options?.filter(o => o.status !== 'ACTIVE') || [];

  const stockTickers = Object.keys(stocksData).slice(0, 30); // Limit to 30 stocks for options

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Options Trading</h1>
          <p className="text-muted-foreground">Buy calls and puts on your favorite stocks</p>
          <div className="mt-3"><OptionsTutorial /></div>
        </div>

        {/* Balance Card */}
        <Card className="bg-gradient-to-r from-primary/10 to-secondary/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Available Balance</p>
                <p className="text-2xl font-bold">{formatCurrency(cashBalance)}</p>
              </div>
              <DollarSign className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Buy Options Panel */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Buy Options
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Stock Selection */}
              <div>
                <label className="text-sm text-muted-foreground mb-2 block">Select Stock</label>
                <Select value={selectedTicker} onValueChange={setSelectedTicker}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {stockTickers.map(ticker => (
                      <SelectItem key={ticker} value={ticker}>
                        {ticker} - {stocksData[ticker]?.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {stock && (
                <div className="bg-muted/50 rounded-lg p-3">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">{stock.ticker}</span>
                    <span className="font-bold">{quote ? formatCurrency(quote.price) : 'Unavailable'}</span>
                  </div>
                  <div className={cn(
                    'text-sm',
                    stock.change >= 0 ? 'text-gain' : 'text-loss'
                  )}>
                    {quote ? `${quote.changePercent >= 0 ? '+' : ''}${quote.changePercent.toFixed(2)}% today` : 'Waiting for a live quote'}
                  </div>
                </div>
              )}

              {/* Option Type */}
              <div>
                <label className="text-sm text-muted-foreground mb-2 block">Option Type</label>
                <Tabs value={optionType} onValueChange={(v) => setOptionType(v as 'CALL' | 'PUT')}>
                  <TabsList className="w-full">
                    <TabsTrigger value="CALL" className="flex-1 gap-1 data-[state=active]:bg-gain data-[state=active]:text-gain-foreground">
                      <ArrowUpCircle className="w-4 h-4" />
                      Call
                    </TabsTrigger>
                    <TabsTrigger value="PUT" className="flex-1 gap-1 data-[state=active]:bg-loss data-[state=active]:text-loss-foreground">
                      <ArrowDownCircle className="w-4 h-4" />
                      Put
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
                <p className="text-xs text-muted-foreground mt-1">
                  {optionType === 'CALL' 
                    ? 'Profit when price goes UP' 
                    : 'Profit when price goes DOWN'}
                </p>
              </div>

              {/* Strike Price Offset */}
              <div>
                <label className="text-sm text-muted-foreground mb-2 block">Strike Price Offset</label>
                <Select value={strikeOffset.toString()} onValueChange={(v) => setStrikeOffset(Number(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="-10">-10% (Deep ITM)</SelectItem>
                    <SelectItem value="-5">-5% (ITM)</SelectItem>
                    <SelectItem value="0">0% (ATM)</SelectItem>
                    <SelectItem value="5">+5% (OTM)</SelectItem>
                    <SelectItem value="10">+10% (Deep OTM)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1">
                  Strike: {formatCurrency(strikePrice)}
                </p>
              </div>

              {/* Expiration */}
              <div>
                <label className="text-sm text-muted-foreground mb-2 block">Expiration</label>
                <Select value={expirationPeriod} onValueChange={setExpirationPeriod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1d">1 Day</SelectItem>
                    <SelectItem value="3d">3 Days</SelectItem>
                    <SelectItem value="1w">1 Week</SelectItem>
                    <SelectItem value="2w">2 Weeks</SelectItem>
                    <SelectItem value="1m">1 Month</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1">
                  Expires: {format(getExpirationDate(), 'MMM d, yyyy')}
                </p>
              </div>

              {/* Quantity */}
              <div>
                <label className="text-sm text-muted-foreground mb-2 block">Contracts</label>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="text-center"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Each contract = 100 shares
                </p>
              </div>

              {/* Order Summary */}
              <div className="bg-secondary/50 rounded-xl p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Premium per share</span>
                  <span>{quote ? formatCurrency(premium) : '—'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Contracts</span>
                  <span>{quantity} × 100 shares</span>
                </div>
                <div className="flex justify-between font-bold text-lg pt-2 border-t">
                  <span>Estimated Cost</span>
                  <span className="text-loss">{quote ? formatCurrency(totalCost) : '—'}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground" role="status">
                {!quote || pricesUnavailable ? 'Live price unavailable. Please wait before trading.'
                  : totalCost > cashBalance ? `Not enough virtual cash: this order needs ${formatCurrency(totalCost)}, but you have ${formatCurrency(cashBalance)}. Reduce the number of contracts or choose a lower-cost option.`
                  : 'Final cost uses the latest price when the order is placed.'}
              </p>

              <Button
                className={cn(
                  "w-full h-12 text-lg",
                  optionType === 'CALL' ? 'bg-gain hover:bg-gain/90' : 'bg-loss hover:bg-loss/90'
                )}
                onClick={handleBuyOption}
                disabled={totalCost > cashBalance || !stock || !quote || pricesUnavailable || !profile || trade.isPending}
              >
                {trade.isPending ? 'Processing…' : `Buy ${optionType}`}
              </Button>
            </CardContent>
          </Card>

          {/* Active Options */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Your Options ({activeOptions.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-24 bg-muted/50 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : activeOptions.length > 0 ? (
                <div className="space-y-4">
                  {activeOptions.map((option) => {
                    const optStock = stocksData[option.ticker];
                    const currentValue = calculateOptionValue(option);
                    const isExpired = isPast(new Date(option.expiration_date));
                    const isInMoney = currentValue > 0;
                    const pnl = currentValue - Number(option.purchase_price);

                    return (
                      <div
                        key={option.id}
                        className={cn(
                          'p-4 rounded-xl border',
                          isExpired ? 'bg-muted/50 opacity-60' : 'bg-card',
                          option.option_type === 'CALL' ? 'border-gain/30' : 'border-loss/30'
                        )}
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              'w-12 h-12 rounded-xl flex items-center justify-center',
                              option.option_type === 'CALL' ? 'bg-gain/20' : 'bg-loss/20'
                            )}>
                              {option.option_type === 'CALL' 
                                ? <TrendingUp className="w-6 h-6 text-gain" />
                                : <TrendingDown className="w-6 h-6 text-loss" />
                              }
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold">{option.ticker}</span>
                                <Badge variant={option.option_type === 'CALL' ? 'default' : 'destructive'}>
                                  {option.option_type}
                                </Badge>
                                {isExpired && <Badge variant="secondary">Expired</Badge>}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Strike: {formatCurrency(Number(option.strike_price))} | 
                                Current: {optStock ? formatCurrency(optStock.price) : 'N/A'}
                              </div>
                              <div className="text-xs text-muted-foreground flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                Expires: {format(new Date(option.expiration_date), 'MMM d, yyyy')}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <div className={cn(
                                'font-bold',
                                pnl >= 0 ? 'text-gain' : 'text-loss'
                              )}>
                                {pnl >= 0 ? '+' : ''}{formatCurrency(pnl)}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Value: {formatCurrency(currentValue)}
                              </div>
                            </div>

                            {!isExpired && (
                              <div className="flex gap-2">
                                {isInMoney && (
                                  <Button
                                    size="sm"
                                    disabled={trade.isPending}
                                    onClick={() => handleExerciseOption(option)}
                                    className="bg-gain hover:bg-gain/90"
                                  >
                                    Exercise
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={trade.isPending}
                                  onClick={() => handleSellOption(option)}
                                >
                                  Sell
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No active options</p>
                  <p className="text-sm">Buy your first option to get started!</p>
                </div>
              )}

              {/* Closed Options */}
              {closedOptions.length > 0 && (
                <div className="mt-8">
                  <h3 className="font-semibold mb-4 text-muted-foreground">Closed Options</h3>
                  <div className="space-y-2">
                    {closedOptions.slice(0, 5).map((option) => (
                      <div
                        key={option.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-muted/30"
                      >
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">{option.option_type}</Badge>
                          <span className="font-medium">{option.ticker}</span>
                          <span className="text-sm text-muted-foreground">
                            Strike: {formatCurrency(Number(option.strike_price))}
                          </span>
                        </div>
                        <Badge variant={option.status === 'EXERCISED' ? 'default' : 'secondary'}>
                          {option.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
};

export default Options;
