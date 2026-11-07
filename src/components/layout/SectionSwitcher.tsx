import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

// Switches between two pages that share one bottom-bar tab.
const SectionSwitcher = ({ items }: { items: { path: string; label: string }[] }) => {
  const { pathname } = useLocation();
  return (
    <div className="inline-flex w-full sm:w-auto rounded-md border border-border bg-card p-1">
      {items.map((i) => (
        <Link key={i.path} to={i.path}
          className={cn('flex-1 sm:flex-none text-center px-4 py-1.5 rounded text-sm font-medium transition-colors',
            pathname === i.path ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
          {i.label}
        </Link>
      ))}
    </div>
  );
};

export const STOCKS_NEWS = [{ path: '/stocks', label: 'Stocks' }, { path: '/news', label: 'News' }];
export const LEAGUES_COMPETE = [{ path: '/leagues', label: 'Leagues' }, { path: '/compete', label: 'Compete' }];
export default SectionSwitcher;
