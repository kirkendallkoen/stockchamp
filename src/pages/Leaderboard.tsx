import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Trophy, Medal, Award, TrendingUp, Crown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const Leaderboard = () => {
  const { user, loading: authLoading } = useAuth();
  const { data: leaderboard, isLoading, isError, refetch } = useLeaderboard();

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

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return 'Unavailable';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="w-6 h-6 text-yellow-500" />;
      case 2:
        return <Medal className="w-6 h-6 text-gray-400" />;
      case 3:
        return <Award className="w-6 h-6 text-amber-600" />;
      default:
        return <span className="w-6 h-6 flex items-center justify-center text-muted-foreground font-bold">#{rank}</span>;
    }
  };

  const getRankStyles = (rank: number) => {
    switch (rank) {
      case 1:
        return 'bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border-yellow-500/50';
      case 2:
        return 'bg-gradient-to-r from-gray-400/20 to-gray-500/20 border-gray-400/50';
      case 3:
        return 'bg-gradient-to-r from-amber-600/20 to-orange-600/20 border-amber-600/50';
      default:
        return '';
    }
  };

  const currentUserRank = leaderboard?.find(entry => entry.user_id === user.id);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Trophy className="w-8 h-8 text-yellow-500" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Leaderboard</h1>
            <p className="text-muted-foreground">Top traders ranked by portfolio value</p>
          </div>
        </div>

        {/* Current User's Rank */}
        {currentUserRank && (
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="text-2xl font-bold text-primary">{currentUserRank.rank ? `#${currentUserRank.rank}` : '—'}</div>
                  <div>
                    <p className="font-medium">Your Ranking</p>
                    <p className="text-sm text-muted-foreground">
                      Account: {formatCurrency(currentUserRank.total_value)}
                    </p>
                  </div>
                </div>
                <TrendingUp className="w-8 h-8 text-primary" />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Leaderboard List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5" />
              Top Traders
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-16 bg-muted/50 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : isError ? (
              <div className="text-center py-8 space-y-3"><p className="text-muted-foreground">Rankings could not be loaded.</p><Button variant="outline" onClick={() => void refetch()}>Try again</Button></div>
            ) : leaderboard && leaderboard.length > 0 ? (
              <div className="space-y-3">
                {leaderboard.map((entry) => (
                  <div
                    key={entry.user_id}
                    className={cn(
                      'flex flex-wrap items-center gap-4 p-4 rounded-xl border transition-all hover:bg-muted/30',
                      getRankStyles(entry.rank),
                      entry.user_id === user.id && 'ring-2 ring-primary'
                    )}
                  >
                    {/* Rank */}
                    <div className="flex-shrink-0 w-10">
                      {entry.rank ? getRankIcon(entry.rank) : '—'}
                    </div>

                    {/* Avatar */}
                    <Avatar className="w-12 h-12">
                      <AvatarImage src={entry.avatar_url || undefined} alt={entry.username} />
                      <AvatarFallback className="bg-primary/20 text-primary font-bold">
                        {entry.username.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>

                    {/* Name */}
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        'font-semibold truncate',
                        entry.user_id === user.id && 'text-primary'
                      )}>
                        {entry.username}
                        {entry.user_id === user.id && ' (You)'}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <span>Cash: {formatCurrency(entry.cash_balance)}</span>
                        <span>Holdings: {formatCurrency(entry.holdings_value)}</span>
                        <span>Options: {formatCurrency(entry.options_value)}</span>
                      </div>
                    </div>

                    {/* Total Value */}
                    <div className="text-right">
                      <p className={cn(
                        'text-lg font-bold',
                        entry.rank <= 3 ? 'text-gain' : ''
                      )}>
                        {formatCurrency(entry.total_value)}
                      </p>
                      <p className="text-xs text-muted-foreground">Total Value</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Trophy className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No traders yet. Be the first!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default Leaderboard;
