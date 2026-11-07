import { useQuery } from '@tanstack/react-query';
import { Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBatchStockQuotes } from '@/hooks/useStockApi';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface MarketClock {
  isOpen: boolean;
  timestamp: string;
  nextOpen: string;
  nextClose: string;
  today: { date: string; open: string; close: string } | null;
}

export function useMarketClock() {
  return useQuery({
    queryKey: ['market-clock'],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('stock-api', { body: { action: 'clock' } });
      // Never throw: a missing clock just shows "unavailable" instead of crashing the page.
      if (error) { console.warn('Market clock unavailable', error); return null; }
      return data as MarketClock;
    },
    refetchInterval: 30000,
  });
}

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: '2-digit' }) + ' ET';
const to12h = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
};
const usd = (n: number) => `$${n.toFixed(2)}`;
const INDEXES = [
  { t: 'SPY', n: 'S&P 500' },
  { t: 'QQQ', n: 'Nasdaq 100' },
  { t: 'DIA', n: 'Dow 30' },
];

const MarketSession = () => {
  const clock = useMarketClock();
  const quotes = useBatchStockQuotes(INDEXES.map((i) => i.t));
  const c = clock.data;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2"><Clock className="w-4 h-4 text-primary" />Market Session</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {clock.isLoading ? <Skeleton className="h-12 w-full" /> : !c ? (
          <p className="text-sm text-muted-foreground">Market status unavailable.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Status</p>
              <p className={cn('font-semibold', c.isOpen ? 'text-gain' : 'text-loss')}>{c.isOpen ? 'Open — trading allowed' : 'Closed — trading paused'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Today's hours</p>
              <p className="font-mono">{c.today ? `${to12h(c.today.open)} – ${to12h(c.today.close)} ET` : 'No session today'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{c.isOpen ? 'Closes' : 'Next open'}</p>
              <p className="font-mono">{fmtTime(c.isOpen ? c.nextClose : c.nextOpen)}</p>
            </div>
          </div>
        )}
        <div className="border-t border-border pt-3">
          <div className="grid grid-cols-4 text-xs text-muted-foreground pb-1">
            <span>Index</span><span className="text-right">Open</span><span className="text-right">Prev close</span><span className="text-right">Last</span>
          </div>
          {INDEXES.map((i) => {
            const q = quotes.data?.quotes.find((x) => x.ticker === i.t);
            return (
              <div key={i.t} className="grid grid-cols-4 text-sm py-1 font-mono">
                <span className="font-sans truncate"><span className="font-semibold">{i.t}</span> <span className="hidden sm:inline text-muted-foreground text-xs">{i.n}</span></span>
                <span className="text-right">{q?.open ? usd(q.open) : '—'}</span>
                <span className="text-right">{q?.previousClose ? usd(q.previousClose) : '—'}</span>
                <span className={cn('text-right', q && (q.price >= (q.previousClose ?? q.price) ? 'text-gain' : 'text-loss'))}>{q ? usd(q.price) : '—'}</span>
              </div>
            );
          })}
          <p className="text-[11px] text-muted-foreground pt-2">Prices from Alpaca (IEX feed), refreshed about every minute. Open is today's open, or the last session's when closed.</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default MarketSession;
