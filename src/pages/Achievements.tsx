import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { useTransactions } from '@/hooks/useTransactions';
import { useHoldings } from '@/hooks/useHoldings';
import { useProfile } from '@/hooks/useProfile';
import {
  Activity, AlertTriangle, Anchor, Archive, ArrowDownRight, ArrowUpRight, Award, BadgeCheck, Banknote, BarChart3,
  Brain, Building2, Camera, CheckCircle2, Clock, Coins, Compass, Crown, Dices, DollarSign, Eye, Fish,
  Flame, Gamepad2, Gauge, Gem, Globe, HandCoins, Heart, Infinity as InfinityIcon, Key, Layers, LineChart,
  Lock, Map as MapIcon, Medal, PawPrint, Percent, Radar, Rocket, Scale, Shield, ShoppingCart, Sparkles,
  Sprout, Split, Star, Tag, Target, Telescope, Ticket, TrendingUp, Trophy, Users, Vault, Wallet, Zap,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { achievementDifficulty } from '@/lib/xp';
import { accountValue } from '@/lib/accountValue';

// Saves newly unlocked achievements (XP by difficulty, awarded once server-side).
const AchievementSync = ({ userId, unlocked }: { userId: string; unlocked: { id: string; name: string; description: string }[] }) => {
  const key = unlocked.map((a) => a.id).join(',');
  useEffect(() => {
    if (!unlocked.length) return;
    supabase.from('achievements').upsert(
      unlocked.map((a) => ({ user_id: userId, achievement_type: a.id, achievement_name: a.name, description: a.description })),
      { onConflict: 'user_id,achievement_type', ignoreDuplicates: true },
    ).then(({ error }) => { if (error) console.error(error); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, key]);
  return null;
};
import { useLivePrices } from '@/hooks/useStockApi';
import { useOptions } from '@/hooks/useOptions';
import { useWatchlist } from '@/hooks/useWatchlist';
import { stocksData } from '@/data/stocks';

interface AchievementStats {
  totalTrades: number;
  holdingsCount: number;
  maxTradeAmount: number;
  totalValue: number;
  buyTrades: number;
  sellTrades: number;
  uniqueSectors: number;
  totalProfit: number;
  cashBalance: number;
  optionsBought: number;
  callsBought: number;
  putsBought: number;
  optionsSold: number;
  optionsExercised: number;
  optionWins: number;
  watchlistCount: number;
  tickersTraded: number;
  metalsHeld: number;
  hasAvatar: boolean;
  hasName: boolean;
  biggestPosition: number;
}

// Clean line icons per badge (no emoji). Unknown ids fall back to Award.
const ACHIEVEMENT_ICONS: Record<string, LucideIcon> = {
  first_trade: Target,
  first_buy: ShoppingCart,
  first_sell: Banknote,
  day_trader: TrendingUp,
  active_trader: Zap,
  power_trader: Flame,
  trading_legend: Crown,
  diversified: Layers,
  diamond_hands: Gem,
  portfolio_master: Trophy,
  collector: Archive,
  sector_explorer: Compass,
  sector_master: Globe,
  big_spender: DollarSign,
  high_roller: Dices,
  whale: Fish,
  mega_whale: Anchor,
  portfolio_growth: Sprout,
  profit_maker: BarChart3,
  double_up: Rocket,
  five_k_club: Star,
  ten_k_titan: Medal,
  millionaire_mindset: Brain,
  stock_mogul: Building2,
  wall_street_wolf: PawPrint,
  cash_is_king: Wallet,
  fully_invested: Gauge,
  balanced_investor: Scale,
  first_option: Ticket,
  bull_call: ArrowUpRight,
  bear_put: ArrowDownRight,
  both_ways: Split,
  options_10: Gamepad2,
  cash_out: HandCoins,
  exerciser: Key,
  option_win: BadgeCheck,
  watcher: Eye,
  watch_10: Telescope,
  tickers_5: MapIcon,
  tickers_20: Radar,
  gold_bug: Coins,
  metal_trio: Vault,
  in_profit: LineChart,
  profit_100: Percent,
  profit_1000: Sparkles,
  all_in: Activity,
  say_cheese: Camera,
  name_tag: Tag,
  broke: AlertTriangle,
  completionist: InfinityIcon,
};

const achievementDefinitions = [
  // Beginner achievements
  {
    id: 'first_trade',
    name: 'First Trade!',
    description: 'Complete your first stock transaction',
    color: 'bg-primary/20 text-primary',
    check: (stats: AchievementStats) => stats.totalTrades >= 1,
    category: 'Beginner',
  },
  {
    id: 'first_buy',
    name: 'First Purchase',
    description: 'Buy your first stock',
    color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.buyTrades >= 1,
    category: 'Beginner',
  },
  {
    id: 'first_sell',
    name: 'First Sale',
    description: 'Sell a stock for the first time',
    color: 'bg-accent/20 text-accent',
    check: (stats: AchievementStats) => stats.sellTrades >= 1,
    category: 'Beginner',
  },
  
  // Trading volume achievements
  {
    id: 'day_trader',
    name: 'Day Trader',
    description: 'Complete 10 trades',
    color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.totalTrades >= 10,
    category: 'Trading',
  },
  {
    id: 'active_trader',
    name: 'Active Trader',
    description: 'Complete 25 trades',
    color: 'bg-yellow/20 text-yellow',
    check: (stats: AchievementStats) => stats.totalTrades >= 25,
    category: 'Trading',
  },
  {
    id: 'power_trader',
    name: 'Power Trader',
    description: 'Complete 50 trades',
    color: 'bg-orange/20 text-orange',
    check: (stats: AchievementStats) => stats.totalTrades >= 50,
    category: 'Trading',
  },
  {
    id: 'trading_legend',
    name: 'Trading Legend',
    description: 'Complete 100 trades',
    color: 'bg-pink/20 text-pink',
    check: (stats: AchievementStats) => stats.totalTrades >= 100,
    category: 'Trading',
  },
  
  // Portfolio diversity achievements
  {
    id: 'diversified',
    name: 'Diversified',
    description: 'Own 3 or more different stocks',
    color: 'bg-accent/20 text-accent',
    check: (stats: AchievementStats) => stats.holdingsCount >= 3,
    category: 'Portfolio',
  },
  {
    id: 'diamond_hands',
    name: 'Diamond Hands',
    description: 'Hold 5 or more different stocks',
    color: 'bg-cyan/20 text-cyan',
    check: (stats: AchievementStats) => stats.holdingsCount >= 5,
    category: 'Portfolio',
  },
  {
    id: 'portfolio_master',
    name: 'Portfolio Master',
    description: 'Hold 10 or more different stocks',
    color: 'bg-yellow/20 text-yellow',
    check: (stats: AchievementStats) => stats.holdingsCount >= 10,
    category: 'Portfolio',
  },
  {
    id: 'collector',
    name: 'The Collector',
    description: 'Hold 15 or more different stocks',
    color: 'bg-purple/20 text-purple',
    check: (stats: AchievementStats) => stats.holdingsCount >= 15,
    category: 'Portfolio',
  },
  {
    id: 'sector_explorer',
    name: 'Sector Explorer',
    description: 'Own stocks from 3+ different sectors',
    color: 'bg-teal/20 text-teal',
    check: (stats: AchievementStats) => stats.uniqueSectors >= 3,
    category: 'Portfolio',
  },
  {
    id: 'sector_master',
    name: 'Sector Master',
    description: 'Own stocks from 5+ different sectors',
    color: 'bg-indigo/20 text-indigo',
    check: (stats: AchievementStats) => stats.uniqueSectors >= 5,
    category: 'Portfolio',
  },
  
  // Spending achievements
  {
    id: 'big_spender',
    name: 'Big Spender',
    description: 'Make a single trade worth $500+',
    color: 'bg-yellow/20 text-yellow',
    check: (stats: AchievementStats) => stats.maxTradeAmount >= 500,
    category: 'Spending',
  },
  {
    id: 'high_roller',
    name: 'High Roller',
    description: 'Make a single trade worth $1,000+',
    color: 'bg-orange/20 text-orange',
    check: (stats: AchievementStats) => stats.maxTradeAmount >= 1000,
    category: 'Spending',
  },
  {
    id: 'whale',
    name: 'Whale',
    description: 'Make a single trade worth $2,500+',
    color: 'bg-blue/20 text-blue',
    check: (stats: AchievementStats) => stats.maxTradeAmount >= 2500,
    category: 'Spending',
  },
  {
    id: 'mega_whale',
    name: 'Mega Whale',
    description: 'Make a single trade worth $5,000+',
    color: 'bg-purple/20 text-purple',
    check: (stats: AchievementStats) => stats.maxTradeAmount >= 5000,
    category: 'Spending',
  },
  
  // Portfolio value achievements
  {
    id: 'portfolio_growth',
    name: 'Growing Portfolio',
    description: 'Increase your total account value to $1,100+',
    color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.totalValue >= 1100,
    category: 'Wealth',
  },
  {
    id: 'profit_maker',
    name: 'Profit Maker',
    description: 'Have a total account value of $1,500+',
    color: 'bg-orange/20 text-orange',
    check: (stats: AchievementStats) => stats.totalValue >= 1500,
    category: 'Wealth',
  },
  {
    id: 'double_up',
    name: 'Portfolio Doubled!',
    description: 'Double your starting balance to $2,000+',
    color: 'bg-pink/20 text-pink',
    check: (stats: AchievementStats) => stats.totalValue >= 2000,
    category: 'Wealth',
  },
  {
    id: 'five_k_club',
    name: '5K Club',
    description: 'Reach a portfolio value of $5,000+',
    color: 'bg-yellow/20 text-yellow',
    check: (stats: AchievementStats) => stats.totalValue >= 5000,
    category: 'Wealth',
  },
  {
    id: 'ten_k_titan',
    name: '10K Titan',
    description: 'Reach a portfolio value of $10,000+',
    color: 'bg-gold/20 text-gold',
    check: (stats: AchievementStats) => stats.totalValue >= 10000,
    category: 'Wealth',
  },
  {
    id: 'millionaire_mindset',
    name: 'Millionaire Mindset',
    description: 'Reach a portfolio value of $25,000+',
    color: 'bg-cyan/20 text-cyan',
    check: (stats: AchievementStats) => stats.totalValue >= 25000,
    category: 'Wealth',
  },
  {
    id: 'stock_mogul',
    name: 'Stock Mogul',
    description: 'Reach a portfolio value of $50,000+',
    color: 'bg-purple/20 text-purple',
    check: (stats: AchievementStats) => stats.totalValue >= 50000,
    category: 'Wealth',
  },
  {
    id: 'wall_street_wolf',
    name: 'Wall Street Wolf',
    description: 'Reach a portfolio value of $100,000+',
    color: 'bg-primary/20 text-primary',
    check: (stats: AchievementStats) => stats.totalValue >= 100000,
    category: 'Wealth',
  },
  
  // Cash management achievements
  {
    id: 'cash_is_king',
    name: 'Cash is King',
    description: 'Have $500+ cash balance',
    color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.cashBalance >= 500,
    category: 'Strategy',
  },
  {
    id: 'fully_invested',
    name: 'All In!',
    description: 'Have less than $50 in cash (fully invested)',
    color: 'bg-loss/20 text-loss',
    check: (stats: AchievementStats) => stats.cashBalance < 50 && stats.holdingsCount > 0,
    category: 'Strategy',
  },
  {
    id: 'balanced_investor',
    name: 'Balanced Investor',
    description: 'Have between $400-$600 cash while holding 3+ stocks',
    color: 'bg-blue/20 text-blue',
    check: (stats: AchievementStats) => stats.cashBalance >= 400 && stats.cashBalance <= 600 && stats.holdingsCount >= 3,
    category: 'Strategy',
  },
  {
    id: 'first_option', name: 'Option Rookie', description: 'Buy your first put or call', color: 'bg-primary/20 text-primary',
    check: (stats: AchievementStats) => stats.optionsBought >= 1,
    category: 'Options',
  },
  {
    id: 'bull_call', name: 'Bull Caller', description: 'Buy a call option', color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.callsBought >= 1,
    category: 'Options',
  },
  {
    id: 'bear_put', name: 'Bear Hugger', description: 'Buy a put option', color: 'bg-loss/20 text-loss',
    check: (stats: AchievementStats) => stats.putsBought >= 1,
    category: 'Options',
  },
  {
    id: 'both_ways', name: 'Both Ways', description: 'Own a call and a put at some point', color: 'bg-secondary/20 text-secondary',
    check: (stats: AchievementStats) => stats.callsBought >= 1 && stats.putsBought >= 1,
    category: 'Options',
  },
  {
    id: 'options_10', name: 'Options Pro', description: 'Buy 10 options contracts', color: 'bg-orange/20 text-orange',
    check: (stats: AchievementStats) => stats.optionsBought >= 10,
    category: 'Options',
  },
  {
    id: 'cash_out', name: 'Cash Out', description: 'Sell an option before it expires', color: 'bg-yellow/20 text-yellow',
    check: (stats: AchievementStats) => stats.optionsSold >= 1,
    category: 'Options',
  },
  {
    id: 'exerciser', name: 'Strike!', description: 'Exercise an option', color: 'bg-blue/20 text-blue',
    check: (stats: AchievementStats) => stats.optionsExercised >= 1,
    category: 'Options',
  },
  {
    id: 'option_win', name: 'In The Money', description: 'Sell an option for more than you paid', color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.optionWins >= 1,
    category: 'Options',
  },
  {
    id: 'watcher', name: 'Window Shopper', description: 'Add a stock to your watchlist', color: 'bg-primary/20 text-primary',
    check: (stats: AchievementStats) => stats.watchlistCount >= 1,
    category: 'Explorer',
  },
  {
    id: 'watch_10', name: 'Eagle Eye', description: 'Watch 10 stocks', color: 'bg-secondary/20 text-secondary',
    check: (stats: AchievementStats) => stats.watchlistCount >= 10,
    category: 'Explorer',
  },
  {
    id: 'tickers_5', name: 'Explorer', description: 'Trade 5 different stocks', color: 'bg-blue/20 text-blue',
    check: (stats: AchievementStats) => stats.tickersTraded >= 5,
    category: 'Explorer',
  },
  {
    id: 'tickers_20', name: 'World Tour', description: 'Trade 20 different stocks', color: 'bg-orange/20 text-orange',
    check: (stats: AchievementStats) => stats.tickersTraded >= 20,
    category: 'Explorer',
  },
  {
    id: 'gold_bug', name: 'Gold Bug', description: 'Hold a precious metal', color: 'bg-yellow/20 text-yellow',
    check: (stats: AchievementStats) => stats.metalsHeld >= 1,
    category: 'Explorer',
  },
  {
    id: 'metal_trio', name: 'Treasure Chest', description: 'Hold 3 different precious metals', color: 'bg-yellow/20 text-yellow',
    check: (stats: AchievementStats) => stats.metalsHeld >= 3,
    category: 'Explorer',
  },
  {
    id: 'in_profit', name: 'In The Green', description: 'Have holdings worth more than you paid', color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.totalProfit > 0,
    category: 'Profit',
  },
  {
    id: 'profit_100', name: 'Hundred Up', description: 'Be up $100 on your holdings', color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.totalProfit >= 100,
    category: 'Profit',
  },
  {
    id: 'profit_1000', name: 'Big Winner', description: 'Be up $1,000 on your holdings', color: 'bg-yellow/20 text-yellow',
    check: (stats: AchievementStats) => stats.totalProfit >= 1000,
    category: 'Profit',
  },
  {
    id: 'all_in', name: 'All In', description: 'Put $800+ into one stock', color: 'bg-loss/20 text-loss',
    check: (stats: AchievementStats) => stats.biggestPosition >= 800,
    category: 'Profit',
  },
  {
    id: 'say_cheese', name: 'Say Cheese', description: 'Add a profile picture', color: 'bg-primary/20 text-primary',
    check: (stats: AchievementStats) => stats.hasAvatar,
    category: 'Fun',
  },
  {
    id: 'name_tag', name: 'Name Tag', description: 'Set your display name', color: 'bg-secondary/20 text-secondary',
    check: (stats: AchievementStats) => stats.hasName,
    category: 'Fun',
  },
  {
    id: 'broke', name: 'Living on the Edge', description: 'Get your cash under $1 while holding stocks', color: 'bg-orange/20 text-orange',
    check: (stats: AchievementStats) => stats.cashBalance < 1 && stats.holdingsCount > 0,
    category: 'Fun',
  },
  {
    id: 'completionist', name: 'Night Owl', description: 'Own stocks, options and a watchlist at once', color: 'bg-blue/20 text-blue',
    check: (stats: AchievementStats) => stats.holdingsCount > 0 && stats.optionsBought > 0 && stats.watchlistCount > 0,
    category: 'Fun',
  },
];

const METALS = new Set(['GLD', 'IAU', 'SLV', 'PPLT', 'PALL', 'SGOL', 'SIVR', 'GLTR']);

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'Beginner': return <Star className="w-4 h-4" />;
    case 'Trading': return <TrendingUp className="w-4 h-4" />;
    case 'Portfolio': return <Gem className="w-4 h-4" />;
    case 'Spending': return <Coins className="w-4 h-4" />;
    case 'Wealth': return <Crown className="w-4 h-4" />;
    case 'Strategy': return <Shield className="w-4 h-4" />;
    case 'Options': return <Target className="w-4 h-4" />;
    case 'Explorer': return <Rocket className="w-4 h-4" />;
    case 'Profit': return <Flame className="w-4 h-4" />;
    case 'Fun': return <Sparkles className="w-4 h-4" />;
    default: return <Award className="w-4 h-4" />;
  }
};

const Achievements = () => {
  const { user, loading: authLoading } = useAuth();
  const { data: transactions } = useTransactions();
  const { data: holdings } = useHoldings();
  const { data: profile } = useProfile();
  const { prices } = useLivePrices();
  const { data: options } = useOptions();
  const { data: watchlist } = useWatchlist();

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

  // Calculate portfolio value
  const cashBalance = profile ? Number(profile.cash_balance) : 0;
  const portfolioValue = holdings?.reduce((total, holding) => {
    const price = prices[holding.ticker] || Number(holding.average_cost);
    return total + (price * holding.quantity);
  }, 0) || 0;
  const account = accountValue(Number(profile?.cash_balance), holdings ?? [], options ?? [], prices);
  const totalValue = account.total ?? 0;

  // Calculate max trade amount
  const maxTradeAmount = transactions?.reduce((max, t) => {
    return Math.max(max, Number(t.total_amount));
  }, 0) || 0;

  // Calculate buy/sell counts
  const buyTrades = transactions?.filter(t => t.transaction_type.toUpperCase() === 'BUY').length || 0;
  const sellTrades = transactions?.filter(t => t.transaction_type.toUpperCase() === 'SELL').length || 0;

  // Calculate unique sectors
  const uniqueSectors = new Set(holdings?.map(h => {
    return stocksData[h.ticker]?.sector || 'Other';
  }) || []).size;

  // Calculate total profit
  const totalCost = holdings?.reduce((total, h) => total + (Number(h.average_cost) * h.quantity), 0) || 0;
  const totalProfit = portfolioValue - totalCost;

  const stats: AchievementStats = {
    totalTrades: transactions?.length || 0,
    holdingsCount: holdings?.length || 0,
    maxTradeAmount,
    totalValue,
    buyTrades,
    sellTrades,
    uniqueSectors,
    totalProfit,
    cashBalance,
    optionsBought: options?.reduce((n, o) => n + o.quantity, 0) || 0,
    callsBought: options?.filter(o => o.option_type.toUpperCase() === 'CALL').length || 0,
    putsBought: options?.filter(o => o.option_type.toUpperCase() === 'PUT').length || 0,
    optionsSold: options?.filter(o => o.status === 'SOLD').length || 0,
    optionsExercised: options?.filter(o => o.status === 'EXERCISED').length || 0,
    optionWins: options?.filter(o => o.status === 'SOLD' && Number(o.sold_price) > Number(o.purchase_price)).length || 0,
    watchlistCount: watchlist?.length || 0,
    tickersTraded: new Set(transactions?.map(t => t.ticker)).size,
    metalsHeld: holdings?.filter(h => METALS.has(h.ticker)).length || 0,
    hasAvatar: !!profile?.avatar_url,
    hasName: !!profile?.username,
    biggestPosition: holdings?.reduce((m, h) => Math.max(m, (prices[h.ticker] || Number(h.average_cost)) * h.quantity), 0) || 0,
  };

  const unlockedCount = achievementDefinitions.filter(a => a.check(stats)).length;

  // Group achievements by category
  const categories = [...new Set(achievementDefinitions.map(a => a.category))];

  return (
    <AppLayout>
      <AchievementSync userId={user.id} unlocked={achievementDefinitions.filter(a => a.check(stats))} />
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Achievements</h1>
          <p className="text-muted-foreground">Track your trading milestones</p>
        </div>

        {/* Progress */}
        <Card className="border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-primary rounded-md flex items-center justify-center">
                  <Trophy className="w-8 h-8 text-primary-foreground" />
                </div>
                <div>
                  <p className="text-4xl font-bold">{unlockedCount} / {achievementDefinitions.length}</p>
                  <p className="text-muted-foreground">Achievements Unlocked</p>
                </div>
              </div>
              <div className="text-right text-sm text-muted-foreground">
                <p>Account: {account.total === null ? '—' : account.total.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}</p>
                <p>Trades: {stats.totalTrades} | Holdings: {stats.holdingsCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Achievements by Category */}
        {categories.map(category => {
          const categoryAchievements = achievementDefinitions.filter(a => a.category === category);
          const categoryUnlocked = categoryAchievements.filter(a => a.check(stats)).length;

          return (
            <div key={category} className="space-y-4">
              <div className="flex items-center gap-2">
                {getCategoryIcon(category)}
                <h2 className="text-xl font-semibold">{category}</h2>
                <span className="text-sm text-muted-foreground">
                  ({categoryUnlocked}/{categoryAchievements.length})
                </span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categoryAchievements.map(achievement => {
                  const isUnlocked = achievement.check(stats);
                  const Icon = ACHIEVEMENT_ICONS[achievement.id] ?? Award;

                  return (
                    <Card
                      key={achievement.id}
                      className={cn(
                        'transition-colors duration-200',
                        isUnlocked ? 'border-primary/30' : 'opacity-60'
                      )}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className={cn(
                            'w-11 h-11 rounded-md flex items-center justify-center flex-shrink-0',
                            isUnlocked ? achievement.color : 'bg-muted text-muted-foreground'
                          )}>
                            {isUnlocked ? <Icon className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <h3 className="font-bold text-sm truncate">{achievement.name}</h3>
                              {isUnlocked && (
                                <CheckCircle2 className="w-4 h-4 text-gain flex-shrink-0" />
                              )}
                            </div>
                            <p className="text-muted-foreground text-xs line-clamp-2">
                              {achievement.description}
                            </p>
                            {(() => { const d = achievementDifficulty(achievement.id); return (
                              <p className="text-[11px] mt-1 font-mono"><span className="text-primary">{d.label}</span><span className="text-muted-foreground"> · +{d.xp} XP</span></p>
                            ); })()}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </AppLayout>
  );
};

export default Achievements;