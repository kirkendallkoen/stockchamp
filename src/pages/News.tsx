import SectionSwitcher, { STOCKS_NEWS } from '@/components/layout/SectionSwitcher';
import { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { formatDistanceToNow, format } from 'date-fns';
import { ExternalLink, Newspaper, Search, X, RefreshCw, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { stocksData } from '@/data/stocks';
import { useNews, type NewsCategory } from '@/hooks/useNews';

const FILTERS: { id: NewsCategory; label: string }[] = [
  { id: 'market', label: 'Market News' },
  { id: 'company', label: 'Company News' },
  { id: 'earnings', label: 'Earnings' },
  { id: 'economic', label: 'Economic News' },
];

const News = () => {
  const { user, loading } = useAuth();
  const [category, setCategory] = useState<NewsCategory>('market');
  const [input, setInput] = useState('');
  const [symbol, setSymbol] = useState('');
  const q = useNews(category, symbol);

  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  const articles = q.data?.pages.flatMap((p) => p.articles) ?? [];
  const fetchedAt = q.data?.pages[0]?.fetchedAt;

  const applySymbol = (e: React.FormEvent) => {
    e.preventDefault();
    const s = input.trim().toUpperCase();
    if (s && !/^[A-Z.]{1,10}$/.test(s)) return;
    setSymbol(s);
  };

  return (
    <AppLayout>
      <div className="space-y-5">
        <SectionSwitcher items={STOCKS_NEWS} />
        <div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2"><Newspaper className="w-7 h-7 text-primary" /> News Center</h1>
          <p className="text-muted-foreground text-sm">Real financial headlines from the Alpaca news feed. Not investment advice.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Button key={f.id} size="sm" variant={category === f.id ? 'default' : 'outline'} onClick={() => setCategory(f.id)}>{f.label}</Button>
          ))}
        </div>

        <form onSubmit={applySymbol} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Filter by ticker, e.g. AAPL" className="pl-9 font-mono uppercase" maxLength={10} aria-label="Ticker symbol" />
          </div>
          <Button type="submit">Search</Button>
          {symbol && <Button type="button" variant="ghost" onClick={() => { setSymbol(''); setInput(''); }} aria-label="Clear ticker"><X className="w-4 h-4" /></Button>}
        </form>

        <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
          {symbol && <span>Showing news for <span className="font-mono text-foreground">{symbol}</span></span>}
          {fetchedAt && <span>Updated {format(new Date(fetchedAt), 'h:mm a')} · refreshes about every 2–5 minutes, so the newest stories can be a few minutes behind.</span>}
          {category !== 'market' && category !== 'company' && <span>{category === 'earnings' ? 'Earnings' : 'Economic'} stories are picked by keywords in the headline.</span>}
        </div>

        {q.isLoading ? (
          <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
        ) : q.isError ? (
          <Card><CardContent className="p-6 text-center space-y-3">
            <AlertTriangle className="w-8 h-8 mx-auto text-loss" />
            <p>Couldn't load the news right now.</p>
            <Button variant="outline" onClick={() => q.refetch()}><RefreshCw className="w-4 h-4 mr-2" />Try again</Button>
          </CardContent></Card>
        ) : articles.length === 0 ? (
          <Card><CardContent className="p-6 text-center text-muted-foreground">No recent stories found{symbol ? ` for ${symbol}` : ''} in this category.</CardContent></Card>
        ) : (
          <div className="space-y-3">
            {articles.map((a) => (
              <Card key={a.id}><CardContent className="p-4 space-y-2">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                  <span className="uppercase tracking-wide text-primary">{a.source}</span>
                  {a.author && <span>· {a.author}</span>}
                  <time dateTime={a.createdAt} title={format(new Date(a.createdAt), 'PPpp')}>· {format(new Date(a.createdAt), 'MMM d, h:mm a')} ({formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })})</time>
                </div>
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="block font-semibold leading-snug hover:text-primary break-words">{a.headline}</a>
                {a.summary && <p className="text-sm text-muted-foreground line-clamp-3 break-words">{a.summary}</p>}
                <div className="flex flex-wrap items-center gap-1.5">
                  {a.symbols.slice(0, 8).map((s) => stocksData[s]
                    ? <Link key={s} to={`/stocks/${s}`}><Badge variant="secondary" className="font-mono">{s}</Badge></Link>
                    : <button key={s} onClick={() => { setSymbol(s); setInput(s); }}><Badge variant="outline" className="font-mono">{s}</Badge></button>)}
                  {a.url && <a href={a.url} target="_blank" rel="noopener noreferrer" className="ml-auto text-xs text-primary inline-flex items-center gap-1">Read article <ExternalLink className="w-3 h-3" /></a>}
                </div>
              </CardContent></Card>
            ))}
            {q.hasNextPage && (
              <Button variant="outline" className="w-full" onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage}>
                {q.isFetchingNextPage ? 'Loading…' : 'Load more'}
              </Button>
            )}
          </div>
        )}
        <p className={cn('text-xs text-muted-foreground')}>Headlines and summaries belong to their publishers; open the article to read the full story.</p>
      </div>
    </AppLayout>
  );
};

export default News;
