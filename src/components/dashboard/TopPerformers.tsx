import { Link } from 'react-router-dom';
import { TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { stocksData, type LiveQuote } from '@/data/stocks';

/** Best performers today by real % change, from the shared live quote feed. */
export function topGainers(quotes: LiveQuote[], n = 5): LiveQuote[] {
  return quotes
    .filter((q) => Number.isFinite(q.changePercent))
    .sort((a, b) => b.changePercent - a.changePercent)
    .slice(0, n);
}

const TopPerformers = ({ quotes, loading }: { quotes: LiveQuote[]; loading: boolean }) => {
  const top = topGainers(quotes);
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2"><TrendingUp className="w-4 h-4 text-gain" />Top Performers Today</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {loading ? [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 w-full" />) : top.length === 0 ? (
          <p className="text-sm text-muted-foreground">No price data yet.</p>
        ) : top.map((q, i) => (
          <Link key={q.ticker} to={`/stocks/${q.ticker}`} className="flex items-center gap-3 py-2 px-2 rounded-md hover:bg-secondary/60 transition-colors">
            <span className="w-5 text-xs text-muted-foreground font-mono">{i + 1}</span>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm">{q.ticker}</p>
              <p className="text-xs text-muted-foreground truncate">{stocksData[q.ticker]?.name ?? ''}</p>
            </div>
            <div className="text-right font-mono">
              <p className="text-sm">${q.price.toFixed(2)}</p>
              <p className={`text-xs ${q.changePercent >= 0 ? 'text-gain' : 'text-loss'}`}>{q.changePercent >= 0 ? '+' : ''}{q.changePercent.toFixed(2)}%</p>
            </div>
          </Link>
        ))}
        <p className="text-[11px] text-muted-foreground pt-2">Ranked by change since the previous close.</p>
      </CardContent>
    </Card>
  );
};

export default TopPerformers;
