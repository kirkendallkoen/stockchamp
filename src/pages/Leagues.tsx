import SectionSwitcher, { LEAGUES_COMPETE } from '@/components/layout/SectionSwitcher';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Users, Plus, KeyRound, Globe, Lock, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useLeagues, useLeagueActions } from '@/hooks/useCompete';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const Leagues = () => {
  const { user, loading } = useAuth();
  const { data: leagues, isLoading } = useLeagues();
  const { create, join } = useLeagueActions();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [open, setOpen] = useState(false);

  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  const mine = leagues?.filter((l) => l.joined) ?? [];
  const open_ = leagues?.filter((l) => !l.joined && l.is_public) ?? [];

  const onJoin = async (v: { leagueId?: string; code?: string }) => {
    try {
      const id = await join.mutateAsync(v);
      toast.success('Joined! You start with a fresh $1,000.');
      navigate(`/leagues/${id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not join');
    }
  };

  const onCreate = async () => {
    if (name.trim().length < 2) return toast.error('Give your league a name');
    try {
      const id = await create.mutateAsync({ name, description: desc, isPublic });
      setOpen(false);
      navigate(`/leagues/${id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not create league');
    }
  };

  const LeagueRow = ({ l }: { l: NonNullable<typeof leagues>[number] }) => (
    <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card/50">
      <div className="w-10 h-10 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
        <Users className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold truncate flex items-center gap-2">
          {l.name}
          {l.is_public ? <Globe className="w-3.5 h-3.5 text-muted-foreground" /> : <Lock className="w-3.5 h-3.5 text-muted-foreground" />}
        </p>
        <p className="text-xs text-muted-foreground truncate">{l.description || 'Private league'} · {l.members} players</p>
      </div>
      {l.joined ? (
        <Button asChild size="sm" variant="secondary"><Link to={`/leagues/${l.id}`}>Open <ChevronRight className="w-4 h-4" /></Link></Button>
      ) : (
        <Button size="sm" onClick={() => onJoin({ leagueId: l.id })} disabled={join.isPending}>Join</Button>
      )}
    </div>
  );

  return (
    <AppLayout>
      <div className="space-y-6">
        <SectionSwitcher items={LEAGUES_COMPETE} />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Trading Leagues</h1>
            <p className="text-muted-foreground">Each league gives you a separate $1,000 of virtual money.</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button className="gap-2"><Plus className="w-4 h-4" />Create league</Button></DialogTrigger>
            <DialogContent className="w-[95vw] max-w-md">
              <DialogHeader><DialogTitle>Create a league</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="space-y-1.5"><Label>Name</Label><Input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Friday Night Traders" /></div>
                <div className="space-y-1.5"><Label>Description</Label><Input value={desc} maxLength={120} onChange={(e) => setDesc(e.target.value)} placeholder="Optional" /></div>
                <div className="flex items-center justify-between">
                  <div><Label>Public</Label><p className="text-xs text-muted-foreground">Anyone can find and join. Off = invite code only.</p></div>
                  <Switch checked={isPublic} onCheckedChange={setIsPublic} />
                </div>
                <Button className="w-full" onClick={onCreate} disabled={create.isPending}>Create</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2"><KeyRound className="w-4 h-4" />Have an invite code?</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-2">
            <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ABC123" maxLength={6} className="font-mono tracking-widest" />
            <Button onClick={() => onJoin({ code })} disabled={code.trim().length < 6 || join.isPending}>Join</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-lg">My leagues</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {isLoading ? <div className="h-16 bg-muted rounded-lg animate-pulse" /> :
              mine.length ? mine.map((l) => <LeagueRow key={l.id} l={l} />) :
              <p className="text-sm text-muted-foreground">You haven't joined a league yet.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Open leagues</CardTitle>
            <CardDescription>Joining earns 25 XP.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {open_.length ? open_.map((l) => <LeagueRow key={l.id} l={l} />) :
              <p className="text-sm text-muted-foreground">You've joined every open league.</p>}
          </CardContent>
        </Card>
        <Badge variant="outline" className="hidden" />
      </div>
    </AppLayout>
  );
};

export default Leagues;
