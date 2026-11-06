import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { isMarketOpen } from '@/lib/marketHours';

interface LiveIndicatorProps {
  className?: string;
}

// Shows whether the US stock market is open right now; rechecks every 30 seconds.
const LiveIndicator = ({ className }: LiveIndicatorProps) => {
  const [open, setOpen] = useState(() => isMarketOpen());
  useEffect(() => {
    const id = setInterval(() => setOpen(isMarketOpen()), 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <span className="relative flex h-2.5 w-2.5">
        {open && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gain opacity-75" />}
        <span className={cn('relative inline-flex rounded-full h-2.5 w-2.5', open ? 'bg-gain' : 'bg-loss')} />
      </span>
      <span className={cn('text-xs font-bold tracking-wider', open ? 'text-gain' : 'text-loss')}>
        {open ? 'MARKET OPEN' : 'MARKET CLOSED'}
      </span>
    </div>
  );
};

export default LiveIndicator;
