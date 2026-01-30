import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  gradient?: 'primary' | 'gain' | 'loss' | 'fun' | 'none';
}

const GlassCard = ({ children, className, gradient = 'none' }: GlassCardProps) => {
  const gradientClasses = {
    primary: 'before:bg-gradient-to-br before:from-primary/20 before:to-accent/10',
    gain: 'before:bg-gradient-to-br before:from-gain/20 before:to-cyan/10',
    loss: 'before:bg-gradient-to-br before:from-loss/20 before:to-orange/10',
    fun: 'before:bg-gradient-to-br before:from-primary/10 before:via-pink/10 before:to-orange/10',
    none: '',
  };

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl',
        'bg-card/70 backdrop-blur-xl',
        'border border-border/50',
        'shadow-xl shadow-primary/5',
        'before:absolute before:inset-0 before:-z-10',
        gradientClasses[gradient],
        className
      )}
    >
      {children}
    </div>
  );
};

export default GlassCard;
