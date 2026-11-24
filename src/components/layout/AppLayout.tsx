import { ReactNode, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/hooks/useProfile';
import { useUnreadMessages } from '@/hooks/useSocial';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Newspaper,
  Bot,
  LayoutDashboard,
  Search,
  Briefcase,
  Star,
  History,
  Trophy,
  LogOut,
  TrendingUp,
  DollarSign,
  Menu,
  Settings,
  Target,
  Medal,
  Users,
  Swords,
  UserPlus,
  MessageSquare,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import StockTicker from '@/components/decorations/StockTicker';
import LiveIndicator from '@/components/decorations/LiveIndicator';

interface AppLayoutProps {
  children: ReactNode;
}

const navItems: { path: string; label: string; icon: typeof Bot; also?: string[] }[] = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/stocks', label: 'Discover', icon: Search },
  { path: '/portfolio', label: 'Portfolio', icon: Briefcase },
  { path: '/options', label: 'Puts & Calls', icon: Target },
  { path: '/watchlist', label: 'Watchlist', icon: Star },
  { path: '/news', label: 'News', icon: Newspaper },
  { path: '/coach', label: 'Wallie', icon: Bot },
  { path: '/leagues', label: 'Leagues', icon: Users },
  { path: '/compete', label: 'Compete', icon: Swords },
  { path: '/friends', label: 'Friends', icon: UserPlus },
  { path: '/messages', label: 'Messages', icon: MessageSquare },
  { path: '/achievements', label: 'Achievements', icon: Medal },
  { path: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { path: '/history', label: 'History', icon: History },
  { path: '/profile', label: 'Settings', icon: Settings },
];

// Bottom tab bar (all screen sizes)
const bottomNavItems = [
  { path: '/', label: 'Home', icon: LayoutDashboard, also: [] as string[] },
  { path: '/stocks', label: 'Stocks &\nNews', icon: Search, also: ['/news'] },
  { path: '/options', label: 'Puts &\nCalls', icon: Target, also: [] as string[] },
  { path: '/leagues', label: 'Leagues &\nCompete', icon: Users, also: ['/compete'] },
  { path: '/coach', label: 'Wallie', icon: Bot, also: [] as string[] },
  { path: '/achievements', label: 'Badges', icon: Medal, also: [] as string[] },
  { path: '/profile', label: 'Profile', icon: Settings, also: [] as string[] },
];

const isItemActive = (
  item: { path: string; also?: string[] },
  pathname: string
) =>
  pathname === item.path ||
  item.also?.includes(pathname) ||
  (item.path === '/coach' && pathname.startsWith('/coach/')) ||
  (item.path === '/messages' && pathname.startsWith('/messages/'));

const AppLayout = ({ children }: AppLayoutProps) => {
  const { signOut } = useAuth();
  const { data: profile } = useProfile();
  const { data: unread } = useUnreadMessages();
  const unreadCount = (unread ?? []).reduce((sum, item) => sum + Number(item.unread), 0);
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getInitials = () => {
    if (profile?.username) {
      return profile.username.charAt(0).toUpperCase();
    }
    return 'U';
  };

  const MenuContent = () => (
    <>
      {/* Logo & Profile */}
      <div className="p-6 border-b border-border/50">
        <Link to="/" className="flex items-center gap-3" onClick={() => setMenuOpen(false)}>
          <div className="w-10 h-10 bg-primary/10 border border-primary/25 rounded-md flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-primary" />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-bold text-foreground">StockSim</span>
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Paper Trading
            </span>
          </div>
        </Link>

        <Link
          to="/profile"
          onClick={() => setMenuOpen(false)}
          className="mt-4 flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors"
        >
          <Avatar className="h-9 w-9 border-2 border-primary/20">
            <AvatarImage src={profile?.avatar_url || undefined} alt="Profile" />
            <AvatarFallback className="bg-primary/10 text-primary text-sm">
              {getInitials()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {profile?.username || 'Set up profile'}
            </p>
            <p className="text-xs text-muted-foreground">View profile</p>
          </div>
        </Link>
      </div>

      {/* Cash Balance */}
      <div className="p-4 mx-4 mt-4 bg-secondary/40 border border-border rounded-md">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <DollarSign className="w-4 h-4" />
            <span>Cash Balance</span>
          </div>
          <LiveIndicator />
        </div>
        <p className="text-2xl font-semibold font-mono text-foreground">
          {profile ? formatCurrency(Number(profile.cash_balance)) : '$0.00'}
        </p>
      </div>

      {/* Full navigation list */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = isItemActive(item, location.pathname);
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMenuOpen(false)}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
                isActive
                  ? 'bg-secondary text-foreground border-l-2 border-primary'
                  : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
              )}
            >
              <item.icon className={cn('w-4 h-4', isActive && 'text-primary')} />
              <span className="font-medium">{item.label}</span>
              {item.path === '/messages' && unreadCount > 0 && <span className="ml-auto rounded-full bg-primary text-primary-foreground px-2 text-xs">{unreadCount > 99 ? '99+' : unreadCount}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Sign Out */}
      <div className="p-4 border-t border-border/50">
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground hover:text-foreground hover:bg-destructive/10"
          onClick={() => {
            signOut();
            setMenuOpen(false);
          }}
        >
          <LogOut className="w-5 h-5 mr-3" />
          Sign Out
        </Button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col overflow-x-hidden w-full max-w-full">
      {/* Header (all screen sizes) */}
      <header className="sticky top-0 z-30 bg-card/95 backdrop-blur-xl border-b border-border">
        <div className="mx-auto max-w-7xl flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 bg-primary/10 border border-primary/25 rounded-md flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-primary" />
            </div>
            <span className="text-lg font-bold text-foreground">StockSim</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="text-right min-w-0">
              <p className="text-xs text-muted-foreground">Balance</p>
              <p className="text-sm font-medium font-mono truncate">
                {profile ? formatCurrency(Number(profile.cash_balance)) : '$0.00'}
              </p>
            </div>

            <Link to="/profile" className="shrink-0">
              <Avatar className="h-9 w-9 border border-border">
                <AvatarImage src={profile?.avatar_url || undefined} alt="Profile" />
                <AvatarFallback className="bg-primary/10 text-primary text-sm">
                  {getInitials()}
                </AvatarFallback>
              </Avatar>
            </Link>

            <Button
              variant="ghost"
              size="icon"
              className="hidden sm:inline-flex h-9 w-9 text-muted-foreground hover:text-foreground hover:bg-destructive/10"
              onClick={() => signOut()}
              aria-label="Sign out"
            >
              <LogOut className="h-5 w-5" />
            </Button>

            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Open menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 p-0 glass-strong">
                <div className="flex flex-col h-full">
                  <MenuContent />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        <StockTicker />
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full min-w-0 overflow-x-hidden pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 lg:py-9 w-full min-w-0">{children}</div>
      </main>

      {/* Bottom Navigation (all screen sizes) */}
      <nav aria-label="Main navigation" className="fixed bottom-0 left-0 right-0 z-30 bg-card/95 backdrop-blur-xl border-t border-border safe-area-pb">
        <div className="mx-auto max-w-4xl grid grid-cols-8 items-stretch py-1 px-1 sm:px-3">
          {bottomNavItems.map((item) => {
            const isActive = isItemActive(item, location.pathname);
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex min-w-0 flex-col items-center gap-1 px-0 py-2 border-t-2 transition-colors',
                  isActive ? 'text-primary border-primary' : 'text-muted-foreground border-transparent hover:text-foreground'
                )}
              >
                <div className="p-1.5">
                  <item.icon className="w-5 h-5" strokeWidth={1.6} />
                </div>
                <span className="text-[9px] sm:text-[11px] font-medium leading-tight text-center max-w-full min-h-7 whitespace-pre-line">
                  {item.label}
                </span>
              </Link>
            );
          })}

          <Button
            type="button"
            variant="ghost"
            aria-label={unreadCount ? `More, ${unreadCount} unread messages` : 'More'}
            onClick={() => setMenuOpen(true)}
            className={cn(
              'relative h-auto min-w-0 flex flex-col items-center gap-1 px-0 py-2 rounded-none border-t-2 border-transparent transition-colors',
              menuOpen ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            <div className="p-1.5">
              <Menu className="w-5 h-5" strokeWidth={1.6} />
              {unreadCount > 0 && <span className="absolute top-0 right-0 rounded-full bg-primary text-primary-foreground px-1 text-[9px] leading-4">{unreadCount > 99 ? '99+' : unreadCount}</span>}
            </div>
            <span className="text-[9px] sm:text-[11px] font-medium leading-tight text-center max-w-full min-h-7 whitespace-pre-line">
              More
            </span>
          </Button>
        </div>
      </nav>
    </div>
  );
};

export default AppLayout;
