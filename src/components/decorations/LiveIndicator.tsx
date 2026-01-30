import { cn } from '@/lib/utils';

interface LiveIndicatorProps {
  className?: string;
  label?: string;
}

const LiveIndicator = ({ className, label = 'LIVE' }: LiveIndicatorProps) => {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <span className="relative flex h-2.5 w-2.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gain opacity-75" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-gain" />
      </span>
      <span className="text-xs font-bold text-gain tracking-wider">{label}</span>
    </div>
  );
};

export default LiveIndicator;
