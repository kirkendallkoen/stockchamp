import { useTradeActivity } from '@/hooks/useTradeActivity';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, TrendingUp, TrendingDown, History } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const RecentTransactions = () => {
  const { data: transactions, isLoading, isError, refetch } = useTradeActivity();

  const recentTransactions = transactions?.slice(0, 5) || [];

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  if (isLoading) {
    return (
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-secondary/50 rounded-xl animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-muted rounded-lg" />
                  <div>
                    <div className="h-4 w-20 bg-muted rounded" />
                    <div className="h-3 w-32 bg-muted rounded mt-1" />
                  </div>
                </div>
                <div className="h-4 w-16 bg-muted rounded" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isError) return <Card><CardHeader><CardTitle>Recent Activity</CardTitle></CardHeader><CardContent className="space-y-3"><p className="text-muted-foreground">Activity could not be loaded.</p><Button variant="outline" onClick={() => void refetch()}>Try again</Button></CardContent></Card>;

  if (recentTransactions.length === 0) {
    return (
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
              <History className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground mb-4">No transactions yet</p>
            <Link to="/stocks">
              <Button className="gradient-primary">
                Make Your First Trade
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Recent Activity</span>
          <Link to="/history">
            <Button variant="ghost" size="sm" className="text-primary">
              View All <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {recentTransactions.map((transaction) => {
            const isBuy = transaction.transaction_type === 'BUY';
            return (
              <div
                key={transaction.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3 bg-secondary/30 rounded-xl"
              >
                <div className="flex items-center gap-3">
                  <div className={cn(
                    'w-10 h-10 rounded-lg flex items-center justify-center',
                    isBuy ? 'bg-gain/20' : 'bg-loss/20'
                  )}>
                    {isBuy ? (
                      <TrendingUp className="w-5 h-5 text-gain" />
                    ) : (
                      <TrendingDown className="w-5 h-5 text-loss" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold">
                      {isBuy ? 'Bought' : transaction.transaction_type === 'EXERCISED' ? 'Exercised' : 'Sold'} {transaction.ticker} {transaction.option_type}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {transaction.quantity} {transaction.unit} • {format(new Date(transaction.created_at), 'MMM d, h:mm a')}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={cn(
                    'font-semibold',
                    isBuy ? 'text-loss' : 'text-gain'
                  )}>
                    {isBuy ? '-' : '+'}{formatCurrency(Number(transaction.total_amount))}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default RecentTransactions;
