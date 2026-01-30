import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/hooks/useProfile';
import { Button } from '@/components/ui/button';
import { 
  LayoutDashboard, 
  Search, 
  Briefcase, 
  Star, 
  History, 
  Trophy,
  LogOut,
  TrendingUp,
  DollarSign,
  Zap
} from 'lucide-react';
import { cn } from '@/lib/utils';
import StockTicker from '@/components/decorations/StockTicker';
import FloatingOrbs from '@/components/decorations/FloatingOrbs';
import LiveIndicator from '@/components/decorations/LiveIndicator';

interface AppLayoutProps {
  children: ReactNode;
}

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/stocks', label: 'Discover', icon: Search },
  { path: '/portfolio', label: 'Portfolio', icon: Briefcase },
  { path: '/watchlist', label: 'Watchlist', icon: Star },
  { path: '/history', label: 'History', icon: History },
  { path: '/achievements', label: 'Achievements', icon: Trophy },
];

const AppLayout = ({ children }: AppLayoutProps) => {
  const { signOut } = useAuth();
  const { data: profile } = useProfile();
  const location = useLocation();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Floating background orbs */}
      <FloatingOrbs />

      {/* Sidebar */}
      <aside className="w-64 glass-strong border-r border-border/50 flex flex-col fixed h-full z-20">
        {/* Logo */}
        <div className="p-6 border-b border-border/50">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 gradient-primary rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
              <TrendingUp className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold gradient-text">
                StockSim
              </span>
              <span className="text-[10px] text-muted-foreground -mt-1 flex items-center gap-1">
                <Zap className="w-2.5 h-2.5 text-yellow" />
                Paper Trading
              </span>
            </div>
          </Link>
        </div>

        {/* Cash Balance */}
        <div className="p-4 mx-4 mt-4 glass rounded-xl relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-accent/5" />
          <div className="relative">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <DollarSign className="w-4 h-4" />
                <span>Cash Balance</span>
              </div>
              <LiveIndicator />
            </div>
            <p className="text-2xl font-bold text-foreground">
              {profile ? formatCurrency(Number(profile.cash_balance)) : '$0.00'}
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30'
                    : 'text-muted-foreground hover:bg-secondary/80 hover:text-foreground hover:translate-x-1'
                )}
              >
                <item.icon className={cn("w-5 h-5", isActive && "animate-bounce-gentle")} />
                <span className="font-medium">{item.label}</span>
                {isActive && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-foreground animate-pulse" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Sign Out */}
        <div className="p-4 border-t border-border/50">
          <Button
            variant="ghost"
            className="w-full justify-start text-muted-foreground hover:text-foreground hover:bg-destructive/10"
            onClick={signOut}
          >
            <LogOut className="w-5 h-5 mr-3" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64">
        {/* Stock Ticker */}
        <div className="sticky top-0 z-10">
          <StockTicker />
        </div>
        
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default AppLayout;
