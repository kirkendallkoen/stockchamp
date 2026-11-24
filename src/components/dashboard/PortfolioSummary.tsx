import { useProfile } from '@/hooks/useProfile';
import { useHoldings } from '@/hooks/useHoldings';
import { useOptions } from '@/hooks/useOptions';
import { accountValue } from '@/lib/accountValue';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, DollarSign, PieChart } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PortfolioSummaryProps {
  stockPrices: Record<string, number>;
}

const PortfolioSummary = ({ stockPrices }: PortfolioSummaryProps) => {
  const { data: profile } = useProfile();
  const { data: holdings } = useHoldings();
  const { data: options } = useOptions();
  const value = accountValue(Number(profile?.cash_balance), holdings ?? [], options ?? [], stockPrices);
  const ready = !!profile && holdings !== undefined && options !== undefined && value.complete;

  const cashBalance = profile ? Number(profile.cash_balance) : 0;
  
  const portfolioValue = value.investments ?? 0;
  const totalCost = value.cost;

  const totalGainLoss = portfolioValue - totalCost;
  const totalGainLossPercent = totalCost > 0 ? (totalGainLoss / totalCost) * 100 : 0;
  const isGain = totalGainLoss >= 0;

  const totalAccountValue = value.total ?? 0;
  const startingBalance = 1000;
  const allTimeGainLoss = totalAccountValue - startingBalance;
  const allTimeGainLossPercent = ((totalAccountValue - startingBalance) / startingBalance) * 100;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const formatPercent = (percent: number) => {
    return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {/* Total Account Value */}
      <Card className="bg-gradient-to-br from-primary/10 to-accent/10 border-0 shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Total Value
          </CardTitle>
          <DollarSign className="h-5 w-5 text-primary" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold">{ready ? formatCurrency(totalAccountValue) : '—'}</div>
          <p className="text-xs text-muted-foreground mt-1">Cash + stocks + options</p>
          <p className={cn(
            'text-sm mt-1 flex items-center gap-1',
            allTimeGainLoss >= 0 ? 'text-gain' : 'text-loss'
          )}>
            {allTimeGainLoss >= 0 ? (
              <TrendingUp className="h-4 w-4" />
            ) : (
              <TrendingDown className="h-4 w-4" />
            )}
            {ready ? `${formatCurrency(Math.abs(allTimeGainLoss))} (${formatPercent(allTimeGainLossPercent)})` : 'Waiting for account values'}
          </p>
        </CardContent>
      </Card>

      {/* Portfolio Value */}
      <Card className="shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Portfolio Value
          </CardTitle>
          <PieChart className="h-5 w-5 text-accent" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold">{ready ? formatCurrency(portfolioValue) : '—'}</div>
          <p className="text-xs text-muted-foreground mt-1">Stocks + estimated options value</p>
          <p className={cn(
            'text-sm mt-1 flex items-center gap-1',
            isGain ? 'text-gain' : 'text-loss'
          )}>
            {isGain ? (
              <TrendingUp className="h-4 w-4" />
            ) : (
              <TrendingDown className="h-4 w-4" />
            )}
            {ready ? `${formatCurrency(Math.abs(totalGainLoss))} (${formatPercent(totalGainLossPercent)})` : 'Waiting for prices'}
          </p>
        </CardContent>
      </Card>

      {/* Cash Balance */}
      <Card className="shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Cash Balance
          </CardTitle>
          <DollarSign className="h-5 w-5 text-gain" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold">{profile ? formatCurrency(cashBalance) : '—'}</div>
          <p className="text-sm mt-1 text-muted-foreground">
            Available to invest
          </p>
        </CardContent>
      </Card>

      {/* Holdings Count */}
      <Card className="shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Holdings
          </CardTitle>
          <PieChart className="h-5 w-5 text-pink" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold">{holdings?.length || 0}</div>
          <p className="text-sm mt-1 text-muted-foreground">
            Different stocks
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default PortfolioSummary;
