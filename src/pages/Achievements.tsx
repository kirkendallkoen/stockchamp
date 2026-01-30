import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { useTransactions } from '@/hooks/useTransactions';
import { useHoldings } from '@/hooks/useHoldings';
import { useProfile } from '@/hooks/useProfile';
import { Trophy, Lock, CheckCircle2, Star, Flame, Target, Zap, Crown, Award, Gem, Medal, Rocket, TrendingUp, Shield, Heart, Clock, Users, Coins, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePriceSimulation } from '@/hooks/usePriceSimulation';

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
}

const achievementDefinitions = [
  // Beginner achievements
  {
    id: 'first_trade',
    name: 'First Trade!',
    description: 'Complete your first stock transaction',
    icon: '🎯',
    color: 'bg-primary/20 text-primary',
    check: (stats: AchievementStats) => stats.totalTrades >= 1,
    category: 'Beginner',
  },
  {
    id: 'first_buy',
    name: 'First Purchase',
    description: 'Buy your first stock',
    icon: '🛒',
    color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.buyTrades >= 1,
    category: 'Beginner',
  },
  {
    id: 'first_sell',
    name: 'First Sale',
    description: 'Sell a stock for the first time',
    icon: '💵',
    color: 'bg-accent/20 text-accent',
    check: (stats: AchievementStats) => stats.sellTrades >= 1,
    category: 'Beginner',
  },
  
  // Trading volume achievements
  {
    id: 'day_trader',
    name: 'Day Trader',
    description: 'Complete 10 trades',
    icon: '📈',
    color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.totalTrades >= 10,
    category: 'Trading',
  },
  {
    id: 'active_trader',
    name: 'Active Trader',
    description: 'Complete 25 trades',
    icon: '⚡',
    color: 'bg-yellow/20 text-yellow',
    check: (stats: AchievementStats) => stats.totalTrades >= 25,
    category: 'Trading',
  },
  {
    id: 'power_trader',
    name: 'Power Trader',
    description: 'Complete 50 trades',
    icon: '🔥',
    color: 'bg-orange/20 text-orange',
    check: (stats: AchievementStats) => stats.totalTrades >= 50,
    category: 'Trading',
  },
  {
    id: 'trading_legend',
    name: 'Trading Legend',
    description: 'Complete 100 trades',
    icon: '👑',
    color: 'bg-pink/20 text-pink',
    check: (stats: AchievementStats) => stats.totalTrades >= 100,
    category: 'Trading',
  },
  
  // Portfolio diversity achievements
  {
    id: 'diversified',
    name: 'Diversified',
    description: 'Own 3 or more different stocks',
    icon: '🎨',
    color: 'bg-accent/20 text-accent',
    check: (stats: AchievementStats) => stats.holdingsCount >= 3,
    category: 'Portfolio',
  },
  {
    id: 'diamond_hands',
    name: 'Diamond Hands',
    description: 'Hold 5 or more different stocks',
    icon: '💎',
    color: 'bg-cyan/20 text-cyan',
    check: (stats: AchievementStats) => stats.holdingsCount >= 5,
    category: 'Portfolio',
  },
  {
    id: 'portfolio_master',
    name: 'Portfolio Master',
    description: 'Hold 10 or more different stocks',
    icon: '🏆',
    color: 'bg-yellow/20 text-yellow',
    check: (stats: AchievementStats) => stats.holdingsCount >= 10,
    category: 'Portfolio',
  },
  {
    id: 'collector',
    name: 'The Collector',
    description: 'Hold 15 or more different stocks',
    icon: '🗃️',
    color: 'bg-purple/20 text-purple',
    check: (stats: AchievementStats) => stats.holdingsCount >= 15,
    category: 'Portfolio',
  },
  {
    id: 'sector_explorer',
    name: 'Sector Explorer',
    description: 'Own stocks from 3+ different sectors',
    icon: '🌍',
    color: 'bg-teal/20 text-teal',
    check: (stats: AchievementStats) => stats.uniqueSectors >= 3,
    category: 'Portfolio',
  },
  {
    id: 'sector_master',
    name: 'Sector Master',
    description: 'Own stocks from 5+ different sectors',
    icon: '🌐',
    color: 'bg-indigo/20 text-indigo',
    check: (stats: AchievementStats) => stats.uniqueSectors >= 5,
    category: 'Portfolio',
  },
  
  // Spending achievements
  {
    id: 'big_spender',
    name: 'Big Spender',
    description: 'Make a single trade worth $500+',
    icon: '💰',
    color: 'bg-yellow/20 text-yellow',
    check: (stats: AchievementStats) => stats.maxTradeAmount >= 500,
    category: 'Spending',
  },
  {
    id: 'high_roller',
    name: 'High Roller',
    description: 'Make a single trade worth $1,000+',
    icon: '🎰',
    color: 'bg-orange/20 text-orange',
    check: (stats: AchievementStats) => stats.maxTradeAmount >= 1000,
    category: 'Spending',
  },
  {
    id: 'whale',
    name: 'Whale',
    description: 'Make a single trade worth $2,500+',
    icon: '🐋',
    color: 'bg-blue/20 text-blue',
    check: (stats: AchievementStats) => stats.maxTradeAmount >= 2500,
    category: 'Spending',
  },
  {
    id: 'mega_whale',
    name: 'Mega Whale',
    description: 'Make a single trade worth $5,000+',
    icon: '🦈',
    color: 'bg-purple/20 text-purple',
    check: (stats: AchievementStats) => stats.maxTradeAmount >= 5000,
    category: 'Spending',
  },
  
  // Portfolio value achievements
  {
    id: 'portfolio_growth',
    name: 'Growing Portfolio',
    description: 'Increase your total account value to $1,100+',
    icon: '🌱',
    color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.totalValue >= 1100,
    category: 'Wealth',
  },
  {
    id: 'profit_maker',
    name: 'Profit Maker',
    description: 'Have a total account value of $1,500+',
    icon: '📊',
    color: 'bg-orange/20 text-orange',
    check: (stats: AchievementStats) => stats.totalValue >= 1500,
    category: 'Wealth',
  },
  {
    id: 'double_up',
    name: 'Portfolio Doubled!',
    description: 'Double your starting balance to $2,000+',
    icon: '🚀',
    color: 'bg-pink/20 text-pink',
    check: (stats: AchievementStats) => stats.totalValue >= 2000,
    category: 'Wealth',
  },
  {
    id: 'five_k_club',
    name: '5K Club',
    description: 'Reach a portfolio value of $5,000+',
    icon: '⭐',
    color: 'bg-yellow/20 text-yellow',
    check: (stats: AchievementStats) => stats.totalValue >= 5000,
    category: 'Wealth',
  },
  {
    id: 'ten_k_titan',
    name: '10K Titan',
    description: 'Reach a portfolio value of $10,000+',
    icon: '🏅',
    color: 'bg-gold/20 text-gold',
    check: (stats: AchievementStats) => stats.totalValue >= 10000,
    category: 'Wealth',
  },
  {
    id: 'millionaire_mindset',
    name: 'Millionaire Mindset',
    description: 'Reach a portfolio value of $25,000+',
    icon: '💎',
    color: 'bg-cyan/20 text-cyan',
    check: (stats: AchievementStats) => stats.totalValue >= 25000,
    category: 'Wealth',
  },
  {
    id: 'stock_mogul',
    name: 'Stock Mogul',
    description: 'Reach a portfolio value of $50,000+',
    icon: '👑',
    color: 'bg-purple/20 text-purple',
    check: (stats: AchievementStats) => stats.totalValue >= 50000,
    category: 'Wealth',
  },
  {
    id: 'wall_street_wolf',
    name: 'Wall Street Wolf',
    description: 'Reach a portfolio value of $100,000+',
    icon: '🐺',
    color: 'bg-primary/20 text-primary',
    check: (stats: AchievementStats) => stats.totalValue >= 100000,
    category: 'Wealth',
  },
  
  // Cash management achievements
  {
    id: 'cash_is_king',
    name: 'Cash is King',
    description: 'Have $500+ cash balance',
    icon: '💵',
    color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.cashBalance >= 500,
    category: 'Strategy',
  },
  {
    id: 'all_in',
    name: 'All In!',
    description: 'Have less than $50 in cash (fully invested)',
    icon: '🎲',
    color: 'bg-loss/20 text-loss',
    check: (stats: AchievementStats) => stats.cashBalance < 50 && stats.holdingsCount > 0,
    category: 'Strategy',
  },
  {
    id: 'balanced_investor',
    name: 'Balanced Investor',
    description: 'Have between $400-$600 cash while holding 3+ stocks',
    icon: '⚖️',
    color: 'bg-blue/20 text-blue',
    check: (stats: AchievementStats) => stats.cashBalance >= 400 && stats.cashBalance <= 600 && stats.holdingsCount >= 3,
    category: 'Strategy',
  },
];

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'Beginner': return <Star className="w-4 h-4" />;
    case 'Trading': return <TrendingUp className="w-4 h-4" />;
    case 'Portfolio': return <Gem className="w-4 h-4" />;
    case 'Spending': return <Coins className="w-4 h-4" />;
    case 'Wealth': return <Crown className="w-4 h-4" />;
    case 'Strategy': return <Shield className="w-4 h-4" />;
    default: return <Award className="w-4 h-4" />;
  }
};

const Achievements = () => {
  const { user, loading: authLoading } = useAuth();
  const { data: transactions } = useTransactions();
  const { data: holdings } = useHoldings();
  const { data: profile } = useProfile();
  const { prices } = usePriceSimulation({ interval: 10000 });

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
  const totalValue = cashBalance + portfolioValue;

  // Calculate max trade amount
  const maxTradeAmount = transactions?.reduce((max, t) => {
    return Math.max(max, Number(t.total_amount));
  }, 0) || 0;

  // Calculate buy/sell counts
  const buyTrades = transactions?.filter(t => t.transaction_type.toUpperCase() === 'BUY').length || 0;
  const sellTrades = transactions?.filter(t => t.transaction_type.toUpperCase() === 'SELL').length || 0;

  // Calculate unique sectors
  const uniqueSectors = new Set(holdings?.map(h => {
    // Map tickers to sectors (simplified)
    const sectors: Record<string, string> = {
      'AAPL': 'Technology', 'MSFT': 'Technology', 'GOOGL': 'Technology', 'NVDA': 'Technology',
      'META': 'Technology', 'AMD': 'Technology', 'INTC': 'Technology',
      'AMZN': 'Consumer', 'WMT': 'Consumer', 'NKE': 'Consumer', 'SBUX': 'Consumer',
      'TSLA': 'Automotive', 'F': 'Automotive', 'GM': 'Automotive',
      'JPM': 'Financial', 'V': 'Financial', 'MA': 'Financial', 'BAC': 'Financial',
      'JNJ': 'Healthcare', 'PFE': 'Healthcare', 'UNH': 'Healthcare',
      'XOM': 'Energy', 'CVX': 'Energy',
      'GLD': 'Commodities', 'SLV': 'Commodities', 'PPLT': 'Commodities',
      'PH': 'Industrial', 'CAT': 'Industrial', 'HON': 'Industrial',
      'NFLX': 'Entertainment', 'DIS': 'Entertainment',
    };
    return sectors[h.ticker] || 'Other';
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
  };

  const unlockedCount = achievementDefinitions.filter(a => a.check(stats)).length;

  // Group achievements by category
  const categories = [...new Set(achievementDefinitions.map(a => a.category))];

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Achievements 🏆</h1>
          <p className="text-muted-foreground">Track your trading milestones</p>
        </div>

        {/* Progress */}
        <Card className="bg-gradient-to-br from-primary/10 to-accent/10 border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 gradient-primary rounded-2xl flex items-center justify-center shadow-lg">
                  <Trophy className="w-8 h-8 text-primary-foreground" />
                </div>
                <div>
                  <p className="text-4xl font-bold">{unlockedCount} / {achievementDefinitions.length}</p>
                  <p className="text-muted-foreground">Achievements Unlocked</p>
                </div>
              </div>
              <div className="text-right text-sm text-muted-foreground">
                <p>Portfolio: ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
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

                  return (
                    <Card
                      key={achievement.id}
                      className={cn(
                        'transition-all duration-300',
                        isUnlocked ? 'shadow-lg border-primary/20' : 'opacity-60'
                      )}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className={cn(
                            'w-12 h-12 rounded-xl flex items-center justify-center text-xl flex-shrink-0',
                            isUnlocked ? achievement.color : 'bg-muted text-muted-foreground'
                          )}>
                            {isUnlocked ? achievement.icon : <Lock className="w-5 h-5" />}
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