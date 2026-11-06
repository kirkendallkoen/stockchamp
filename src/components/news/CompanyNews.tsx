import { Link } from 'react-router-dom';
import { formatDistanceToNow, format } from 'date-fns';
import { ExternalLink, Newspaper } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useNews } from '@/hooks/useNews';

/** Latest real headlines for one stock, from the same news feed as the News page. */
const CompanyNews = ({ ticker }: { ticker: string }) => {
  const q = useNews('market', ticker);
  const articles = (q.data?.pages[0]?.articles ?? []).slice(0, 5);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2"><Newspaper className="w-5 h-5 text-primary" />What's happening with this company?</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {q.isLoading ? (
          [0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)
        ) : q.isError ? (
          <div className="text-sm text-muted-foreground flex items-center gap-2">Couldn't load news. <Button size="sm" variant="outline" onClick={() => q.refetch()}>Retry</Button></div>
        ) : articles.length === 0 ? (
          <p className="text-sm text-muted-foreground">No recent news for {ticker}.</p>
        ) : (
          articles.map((a) => (
            <a key={a.id} href={a.url} target="_blank" rel="noopener noreferrer" className="block border-b border-border last:border-0 pb-3 last:pb-0 group">
              <p className="font-medium leading-snug group-hover:text-primary break-words">{a.headline} <ExternalLink className="inline w-3 h-3" /></p>
              <p className="text-xs text-muted-foreground mt-1">
                <span className="uppercase text-primary">{a.source}</span> · <time dateTime={a.createdAt} title={format(new Date(a.createdAt), 'PPpp')}>{formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}</time>
              </p>
            </a>
          ))
        )}
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
          <span>News may be a few minutes behind.</span>
          <Link to="/news" className="text-primary">All news</Link>
        </div>
      </CardContent>
    </Card>
  );
};

export default CompanyNews;
