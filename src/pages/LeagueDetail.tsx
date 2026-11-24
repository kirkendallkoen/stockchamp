import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Copy, LogOut, Crown, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useLeague, useLeagueActions } from '@/hooks/useCompete';
import { useLivePrices } from '@/hooks/useStockApi';
import { stocksData } from '@/data/stocks';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import LeagueChat from '@/components/leagues/LeagueChat';

const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

const LeagueDetail = () => {
  const { id } = useParams();
  const { user, loading } = useAuth();
  const { data, isLoading } = useLeague(id);
  const { prices, isError: pricesUnavailable } = useLivePrices();
  const { trade, leave } = useLeagueActions();
  const navigate = useNavigate();
  const [ticker, setTicker] = useState('AAPL');
  const [qty, setQty] = useState(1);

  const standings = useMemo(() => {
    if (!data) return [];
    return data.members.map((m) => {
      const held = data.holdings.filter((h) => h.user_id === m.user_id);
      const value = held.reduce((s, h) => s + (prices[h.ticker] || Number(h.average_cost)) * h.quantity, 0);
      const p = data.profiles.find((x) => x.user_id === m.user_id);
      return { ...m, name: p?.username || 'Trader', avatar: p?.avatar_url, total: Number(m.cash_balance) + value };
    }).sort((a, b) => b.total - a.total);
  }, [data, prices]);

  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  const me = data?.members.find((m) => m.user_id === user.id);
  const myHoldings = data?.holdings.filter((h) => h.user_id === user.id) ?? [];
  const price = prices[ticker];
  const stock = stocksData[ticker];
  const start = Number(data?.league?.starting_cash ?? 1000);
  const orderCost = Math.round((price ?? 0) * qty * 100) / 100;
  const insufficientCash = orderCost > Number(me?.cash_balance ?? 0);
  const ownedQuantity = myHoldings.find(h => h.ticker === ticker)?.quantity ?? 0;

  const doTrade = async (side: 'BUY' | 'SELL') => {
    if (trade.isPending || !id || !me) return;
    if (!price || pricesUnavailable) return toast.error('Price not loaded yet');
    if (side === 'BUY' && insufficientCash) return toast.error('Not enough league cash. Reduce the order size.');
    if (side === 'SELL' && qty > ownedQuantity) return toast.error('Not enough shares in this league.');
    try {
      await trade.mutateAsync({ action: 'league', leagueId: id, ticker, company: stock?.name ?? ticker, qty, side });
      toast.success(`${side === 'BUY' ? 'Bought' : 'Sold'} ${qty} ${ticker} · +10 XP`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Trade failed');
    }
  };

  if (!isLoading && (!data?.league || !me)) {
    return <AppLayout><p className="text-muted-foreground">You're not in this league.</p></AppLayout>;
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <Button variant="ghost" size="sm" className="gap-2 -ml-2" onClick={() => navigate('/leagues')}><ArrowLeft className="w-4 h-4" />Leagues</Button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold truncate">{data?.league?.name}</h1>
            <p className="text-muted-foreground">{data?.league?.description}</p>
          </div>
          <div className="flex gap-2">
            {data?.league && (
              <Button variant="outline" size="sm" className="gap-2 font-mono" onClick={() => { navigator.clipboard.writeText(data.league!.invite_code); toast.success('Invite code copied'); }}>
                <Copy className="w-4 h-4" />{data.league.invite_code}
              </Button>
            )}
            <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground" onClick={async () => { await leave.mutateAsync(id!); navigate('/leagues'); }}>
              <LogOut className="w-4 h-4" />Leave
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">League cash</p><p className="text-xl font-bold">{money(Number(me?.cash_balance ?? 0))}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Your league value</p>
            {(() => { const t = standings.find((s) => s.user_id === user.id)?.total ?? start; return (
              <p className={cn('text-xl font-bold', t >= start ? 'text-gain' : 'text-loss')}>{money(t)}</p>); })()}
          </CardContent></Card>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-lg">Trade in this league</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Select value={ticker} onValueChange={setTicker}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {Object.values(stocksData).map((s) => <SelectItem key={s.ticker} value={s.ticker}>{s.ticker} · {s.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Math.floor(Number(e.target.value) || 1)))} className="w-20" />
            </div>
            <p className="text-sm text-muted-foreground">
              {price ? <>Price {money(price)} · Estimated cost <span className="text-foreground font-semibold">{money(orderCost)}</span></> : 'Loading live price…'}
            </p>
            <p className="text-xs text-muted-foreground" role="status">
              {insufficientCash ? 'Not enough league cash. Reduce the order size.' : 'Final cost uses the latest price when the order is placed.'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => doTrade('BUY')} disabled={trade.isPending || !price || pricesUnavailable || !me || insufficientCash}>Buy</Button>
              <Button variant="secondary" onClick={() => doTrade('SELL')} disabled={trade.isPending || !price || pricesUnavailable || qty > ownedQuantity}>Sell</Button>
            </div>
            {myHoldings.length > 0 && (
              <div className="pt-2 space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Your league holdings</p>
                {myHoldings.map((h) => (
                  <button key={h.id} onClick={() => setTicker(h.ticker)} className="w-full flex justify-between text-sm py-1.5 border-b border-border/60 last:border-0">
                    <span className="font-medium">{h.ticker} × {h.quantity}</span>
                    <span>{money((prices[h.ticker] || Number(h.average_cost)) * h.quantity)}</span>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-lg">Standings</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {standings.map((s, i) => (
              <div key={s.id} className={cn('flex items-center gap-3 p-3 rounded-lg border border-border', s.user_id === user.id && 'border-primary/60 bg-primary/5')}>
                <span className="w-6 text-center font-bold text-muted-foreground">{i === 0 ? <Crown className="w-5 h-5 text-primary mx-auto" /> : i + 1}</span>
                <Avatar className="w-9 h-9"><AvatarImage src={s.avatar || undefined} /><AvatarFallback>{s.name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                <span className="flex-1 truncate font-medium">{s.name}{s.user_id === user.id && ' (You)'}</span>
                <div className="text-right">
                  <p className="font-semibold">{money(s.total)}</p>
                  <p className={cn('text-xs', s.total >= start ? 'text-gain' : 'text-loss')}>{(((s.total - start) / start) * 100).toFixed(2)}%</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        {id && <LeagueChat leagueId={id} userId={user.id} names={Object.fromEntries((data?.profiles ?? []).map((p) => [p.user_id, p.username || 'Trader']))} />}
      </div>
    </AppLayout>
  );
};

export default LeagueDetail;
