import { useAuth } from '@/contexts/AuthContext';
import { useTradeActivity } from '@/hooks/useTradeActivity';
import { Button } from '@/components/ui/button';
import { Navigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, History as HistoryIcon } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const History = () => {
  const { user, loading: authLoading } = useAuth();
  const { data: transactions, isLoading: transactionsLoading, isError, refetch } = useTradeActivity();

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

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  if (transactionsLoading) {
    return (
      <AppLayout>
        <div className="space-y-8">
          <div>
            <h1 className="text-3xl font-bold">Transaction History</h1>
            <p className="text-muted-foreground">Your complete trading log</p>
          </div>
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map(i => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="flex justify-between">
                    <div className="h-6 w-40 bg-muted rounded" />
                    <div className="h-6 w-24 bg-muted rounded" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  // Group transactions by date
  const groupedTransactions = transactions?.reduce((groups, transaction) => {
    const date = format(new Date(transaction.created_at), 'MMMM d, yyyy');
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(transaction);
    return groups;
  }, {} as Record<string, typeof transactions>) || {};

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Transaction History</h1>
          <p className="text-muted-foreground">Your complete trading log</p>
        </div>

        {isError ? <div className="space-y-3"><p className="text-muted-foreground">Trade history could not be loaded.</p><Button variant="outline" onClick={() => void refetch()}>Try again</Button></div> : transactions?.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <div className="w-20 h-20 mx-auto bg-secondary rounded-full flex items-center justify-center mb-6">
                <HistoryIcon className="w-10 h-10 text-muted-foreground" />
              </div>
              <h2 className="text-2xl font-bold mb-2">No transactions yet</h2>
              <p className="text-muted-foreground">Your trading history will appear here once you make your first trade!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedTransactions).map(([date, dayTransactions]) => (
              <Card key={date}>
                <CardHeader>
                  <CardTitle className="text-lg">{date}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {dayTransactions?.map(transaction => {
                      const isBuy = transaction.transaction_type === 'BUY';

                      return (
                        <div
                          key={transaction.id}
                          className="flex flex-wrap items-center justify-between gap-3 p-4 bg-secondary/30 rounded-xl"
                        >
                          <div className="flex items-center gap-4">
                            <div className={cn(
                              'w-12 h-12 rounded-xl flex items-center justify-center',
                              isBuy ? 'bg-gain/20' : 'bg-loss/20'
                            )}>
                              {isBuy ? (
                                <TrendingUp className="w-6 h-6 text-gain" />
                              ) : (
                                <TrendingDown className="w-6 h-6 text-loss" />
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-lg">
                                {isBuy ? 'Bought' : transaction.transaction_type === 'EXERCISED' ? 'Exercised' : 'Sold'} {transaction.ticker} {transaction.option_type}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {transaction.quantity} {transaction.unit}{transaction.unit === 'shares' || isBuy ? ` @ ${formatCurrency(Number(transaction.price_per_share))}` : ''}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {format(new Date(transaction.created_at), 'h:mm a')}
                              </p>
                            </div>
                          </div>

                          <div className="text-right">
                            <p className={cn(
                              'text-xl font-bold',
                              isBuy ? 'text-loss' : 'text-gain'
                            )}>
                              {isBuy ? '-' : '+'}{formatCurrency(Number(transaction.total_amount))}
                            </p>
                            <span className={cn(
                              'text-xs px-2 py-1 rounded-full',
                              isBuy ? 'bg-gain/20 text-gain' : 'bg-loss/20 text-loss'
                            )}>
                              {transaction.transaction_type}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default History;
