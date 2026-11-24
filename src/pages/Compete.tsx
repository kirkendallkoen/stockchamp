import SectionSwitcher, { LEAGUES_COMPETE } from '@/components/layout/SectionSwitcher';
import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Trophy, Zap, Users, Globe, Calendar, Crown, Medal, Award, ChevronRight, UserPlus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useMyXp, useXpRankings, useTrophies } from '@/hooks/useCompete';
import { levelFromXp, seasonName, weekEnds, seasonEnds, XP_RULES } from '@/lib/xp';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

const timeLeft = (end: Date) => {
  const ms = end.getTime() - Date.now();
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  return d > 0 ? `${d}d ${h}h left` : `${h}h left`;
};

const placeIcon = (i: number) =>
  i === 0 ? <Crown className="w-5 h-5 text-primary" /> : i === 1 ? <Medal className="w-5 h-5 text-muted-foreground" /> : i === 2 ? <Award className="w-5 h-5 text-orange" /> : <span className="text-sm font-bold text-muted-foreground">{i + 1}</span>;

const Compete = () => {
  const { user, loading } = useAuth();
  const [period, setPeriod] = useState<'week' | 'season'>('week');
  const [scope, setScope] = useState<'global' | 'friends'>('global');
  const { data: xp = 0 } = useMyXp();
  const { data: rankings, isLoading } = useXpRankings(period, scope === 'friends');
  const { data: trophies } = useTrophies();

  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  const lvl = levelFromXp(xp);
  const myRank = rankings?.findIndex((r) => r.user_id === user.id) ?? -1;

  return (
    <AppLayout>
      <div className="space-y-6">
        <SectionSwitcher items={LEAGUES_COMPETE} />
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Compete</h1>
          <p className="text-muted-foreground">Earn XP, climb weekly and seasonal rankings, win trophies.</p>
        </div>

        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-md bg-primary/15 text-primary flex items-center justify-center font-bold text-lg">{lvl.level}</div>
                <div><p className="text-xs text-muted-foreground uppercase tracking-wider">Level</p><p className="font-semibold">{xp.toLocaleString()} XP total</p></div>
              </div>
              <Zap className="w-6 h-6 text-primary" />
            </div>
            <Progress value={lvl.progress * 100} />
            <p className="text-xs text-muted-foreground">{lvl.needed - lvl.current} XP to level {lvl.level + 1}</p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-3">
          <Button asChild variant="outline" className="h-auto py-3 justify-between"><Link to="/leagues"><span className="flex items-center gap-2"><Users className="w-4 h-4" />Leagues</span><ChevronRight className="w-4 h-4" /></Link></Button>
          <Button asChild variant="outline" className="h-auto py-3 justify-between"><Link to="/friends"><span className="flex items-center gap-2"><UserPlus className="w-4 h-4" />Friends</span><ChevronRight className="w-4 h-4" /></Link></Button>
        </div>

        <Card>
          <CardHeader className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <CardTitle className="text-lg flex items-center gap-2"><Calendar className="w-5 h-5" />
                {period === 'week' ? 'Weekly competition' : `Season: ${seasonName()}`}
              </CardTitle>
              <span className="text-xs text-muted-foreground">{timeLeft(period === 'week' ? weekEnds() : seasonEnds())}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Tabs value={period} onValueChange={(v) => setPeriod(v as 'week' | 'season')}>
                <TabsList><TabsTrigger value="week">This week</TabsTrigger><TabsTrigger value="season">Season</TabsTrigger></TabsList>
              </Tabs>
              <Tabs value={scope} onValueChange={(v) => setScope(v as 'global' | 'friends')}>
                <TabsList>
                  <TabsTrigger value="global" className="gap-1"><Globe className="w-3.5 h-3.5" />Everyone</TabsTrigger>
                  <TabsTrigger value="friends" className="gap-1"><Users className="w-3.5 h-3.5" />Friends</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            {myRank >= 0 && <p className="text-sm">You're <span className="text-primary font-semibold">#{myRank + 1}</span> with {rankings![myRank].xp} XP. Top 3 win a trophy.</p>}
          </CardHeader>
          <CardContent className="space-y-2">
            {isLoading ? <div className="h-16 bg-muted rounded-lg animate-pulse" /> :
              rankings?.map((r, i) => (
                <div key={r.user_id} className={cn('flex items-center gap-3 p-3 rounded-lg border border-border', r.user_id === user.id && 'border-primary/60 bg-primary/5')}>
                  <span className="w-6 flex justify-center">{placeIcon(i)}</span>
                  <Avatar className="w-9 h-9"><AvatarImage src={r.avatar_url || undefined} /><AvatarFallback>{(r.username || 'T').slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                  <span className="flex-1 truncate font-medium">{r.username || 'Trader'}{r.user_id === user.id && ' (You)'}</span>
                  <span className="font-semibold">{r.xp} XP</span>
                </div>
              ))}
            {scope === 'friends' && rankings?.length === 1 && (
              <p className="text-sm text-muted-foreground text-center pt-2">Add friends to compete with them. <Link className="text-primary" to="/friends">Find friends</Link></p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Trophy className="w-5 h-5" />Trophy case</CardTitle></CardHeader>
          <CardContent>
            {trophies?.length ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {trophies.map((t) => (
                  <div key={t.id} className="p-3 rounded-lg border border-border text-center">
                    <div className="flex items-center justify-center gap-1.5 text-sm font-semibold">
                      {t.place === 1 ? <Crown className="w-4 h-4 text-primary" /> : t.place === 2 ? <Medal className="w-4 h-4 text-muted-foreground" /> : <Award className="w-4 h-4 text-orange" />}
                      {t.place === 1 ? '1st' : t.place === 2 ? '2nd' : '3rd'}
                    </div>
                    <p className="text-sm font-semibold">{t.kind === 'weekly' ? 'Weekly' : 'Season'} #{t.place}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.kind === 'weekly' ? `Week of ${new Date(t.period_start).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}` : seasonName(new Date(t.period_start + 'T00:00:00Z'))}
                    </p>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-muted-foreground">Finish in the top 3 of a week or season to win your first trophy.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-lg">How to earn XP</CardTitle></CardHeader>
          <CardContent className="space-y-1.5">
            {XP_RULES.map((r) => (
              <div key={r.label} className="flex justify-between text-sm"><span className="text-muted-foreground">{r.label}</span><span className="font-semibold text-primary">+{r.xp} XP</span></div>
            ))}
            <p className="text-xs text-muted-foreground pt-2">Weeks run Monday–Sunday and seasons run one calendar month (UTC). All money is virtual.</p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default Compete;
