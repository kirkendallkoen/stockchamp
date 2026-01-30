import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { useTransactions } from '@/hooks/useTransactions';
import { useHoldings } from '@/hooks/useHoldings';
import { useProfile } from '@/hooks/useProfile';
import { Trophy, Lock, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const achievementDefinitions = [
  {
    id: 'first_trade',
    name: 'First Trade!',
    description: 'Complete your first stock transaction',
    icon: '🎯',
    color: 'bg-primary/20 text-primary',
    check: (stats: AchievementStats) => stats.totalTrades >= 1,
  },
  {
    id: 'diversified',
    name: 'Diversified',
    description: 'Own 3 or more different stocks',
    icon: '🎨',
    color: 'bg-accent/20 text-accent',
    check: (stats: AchievementStats) => stats.holdingsCount >= 3,
  },
  {
    id: 'day_trader',
    name: 'Day Trader',
    description: 'Complete 10 trades',
    icon: '📈',
    color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.totalTrades >= 10,
  },
  {
    id: 'big_spender',
    name: 'Big Spender',
    description: 'Make a single trade worth $500+',
    icon: '💰',
    color: 'bg-yellow/20 text-yellow',
    check: (stats: AchievementStats) => stats.maxTradeAmount >= 500,
  },
  {
    id: 'portfolio_growth',
    name: 'Growing Portfolio',
    description: 'Increase your total account value to $1,100+',
    icon: '🌱',
    color: 'bg-gain/20 text-gain',
    check: (stats: AchievementStats) => stats.totalValue >= 1100,
  },
  {
    id: 'profit_maker',
    name: 'Profit Maker',
    description: 'Have a total account value of $1,500+',
    icon: '🏆',
    color: 'bg-orange/20 text-orange',
    check: (stats: AchievementStats) => stats.totalValue >= 1500,
  },
  {
    id: 'diamond_hands',
    name: 'Diamond Hands',
    description: 'Hold 5 or more different stocks',
    icon: '💎',
    color: 'bg-cyan/20 text-cyan',
    check: (stats: AchievementStats) => stats.holdingsCount >= 5,
  },
  {
    id: 'double_up',
    name: 'Portfolio Doubled!',
    description: 'Double your starting balance to $2,000+',
    icon: '🚀',
    color: 'bg-pink/20 text-pink',
    check: (stats: AchievementStats) => stats.totalValue >= 2000,
  },
];

interface AchievementStats {
  totalTrades: number;
  holdingsCount: number;
  maxTradeAmount: number;
  totalValue: number;
}

// Mock current prices
const currentPrices: Record<string, number> = {
  'AAPL': 178.50,
  'MSFT': 378.91,
  'GOOGL': 141.80,
  'AMZN': 178.25,
  'TSLA': 248.50,
  'NVDA': 875.30,
  'META': 505.75,
  'BRK.B': 408.50,
  'JPM': 195.20,
  'V': 275.40,
  'WMT': 162.30,
  'DIS': 112.50,
};

const Achievements = () => {
  const { user, loading: authLoading } = useAuth();
  const { data: transactions } = useTransactions();
  const { data: holdings } = useHoldings();
  const { data: profile } = useProfile();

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
    const price = currentPrices[holding.ticker] || Number(holding.average_cost);
    return total + (price * holding.quantity);
  }, 0) || 0;
  const totalValue = cashBalance + portfolioValue;

  // Calculate max trade amount
  const maxTradeAmount = transactions?.reduce((max, t) => {
    return Math.max(max, Number(t.total_amount));
  }, 0) || 0;

  const stats: AchievementStats = {
    totalTrades: transactions?.length || 0,
    holdingsCount: holdings?.length || 0,
    maxTradeAmount,
    totalValue,
  };

  const unlockedCount = achievementDefinitions.filter(a => a.check(stats)).length;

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
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 gradient-primary rounded-2xl flex items-center justify-center shadow-lg">
                <Trophy className="w-8 h-8 text-primary-foreground" />
              </div>
              <div>
                <p className="text-4xl font-bold">{unlockedCount} / {achievementDefinitions.length}</p>
                <p className="text-muted-foreground">Achievements Unlocked</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Achievements Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {achievementDefinitions.map(achievement => {
            const isUnlocked = achievement.check(stats);

            return (
              <Card
                key={achievement.id}
                className={cn(
                  'transition-all duration-300',
                  isUnlocked ? 'shadow-lg' : 'opacity-60'
                )}
              >
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className={cn(
                      'w-14 h-14 rounded-2xl flex items-center justify-center text-2xl',
                      isUnlocked ? achievement.color : 'bg-muted text-muted-foreground'
                    )}>
                      {isUnlocked ? achievement.icon : <Lock className="w-6 h-6" />}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold text-lg">{achievement.name}</h3>
                        {isUnlocked && (
                          <CheckCircle2 className="w-5 h-5 text-gain" />
                        )}
                      </div>
                      <p className="text-muted-foreground text-sm">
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
    </AppLayout>
  );
};

export default Achievements;
