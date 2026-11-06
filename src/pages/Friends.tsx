import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Search, UserPlus, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useFriends, useSearchPlayers, useFriendActions } from '@/hooks/useCompete';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const Person = ({ name, avatar, children }: { name: string; avatar: string | null; children: React.ReactNode }) => (
  <div className="flex items-center gap-3 p-3 rounded-lg border border-border">
    <Avatar className="w-9 h-9"><AvatarImage src={avatar || undefined} /><AvatarFallback>{name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
    <span className="flex-1 truncate font-medium">{name}</span>
    {children}
  </div>
);

const Friends = () => {
  const { user, loading } = useAuth();
  const [term, setTerm] = useState('');
  const { data: friends } = useFriends();
  const { data: results } = useSearchPlayers(term);
  const { add, accept, remove } = useFriendActions();

  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  const accepted = friends?.filter((f) => f.status === 'accepted') ?? [];
  const incoming = friends?.filter((f) => f.status === 'pending' && f.incoming) ?? [];
  const outgoing = friends?.filter((f) => f.status === 'pending' && !f.incoming) ?? [];
  const known = new Set(friends?.map((f) => f.other_id));

  const run = async (p: Promise<unknown>, ok: string) => {
    try { await p; toast.success(ok); } catch (e) { toast.error(e instanceof Error ? e.message : 'Something went wrong'); }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Friends</h1>
          <p className="text-muted-foreground">Add friends to compete in the friends rankings. Share a league invite code to play together.</p>
        </div>

        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base">Find players by name</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Type a name…" className="pl-9" />
            </div>
            {results?.map((p) => (
              <Person key={p.user_id} name={p.username || 'Trader'} avatar={p.avatar_url}>
                {known.has(p.user_id) ? <span className="text-xs text-muted-foreground">Added</span> :
                  <Button size="sm" className="gap-1" onClick={() => run(add.mutateAsync(p.user_id), 'Friend request sent')}><UserPlus className="w-4 h-4" />Add</Button>}
              </Person>
            ))}
            {term.trim().length >= 2 && results?.length === 0 && <p className="text-sm text-muted-foreground">No players found.</p>}
          </CardContent>
        </Card>

        {incoming.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-lg">Requests</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {incoming.map((f) => (
                <Person key={f.id} name={f.name} avatar={f.avatar_url}>
                  <Button size="icon" className="h-8 w-8" onClick={() => run(accept.mutateAsync(f.id), `You and ${f.name} are friends`)}><Check className="w-4 h-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => run(remove.mutateAsync(f.id), 'Request declined')}><X className="w-4 h-4" /></Button>
                </Person>
              ))}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">My friends ({accepted.length})</CardTitle>
            {outgoing.length > 0 && <CardDescription>{outgoing.length} request{outgoing.length > 1 ? 's' : ''} waiting for a reply</CardDescription>}
          </CardHeader>
          <CardContent className="space-y-2">
            {accepted.length ? accepted.map((f) => (
              <Person key={f.id} name={f.name} avatar={f.avatar_url}>
                <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => run(remove.mutateAsync(f.id), 'Friend removed')}>Remove</Button>
              </Person>
            )) : <p className="text-sm text-muted-foreground">No friends yet. Search above to add some.</p>}
            {outgoing.map((f) => (
              <Person key={f.id} name={f.name} avatar={f.avatar_url}>
                <span className="text-xs text-muted-foreground">Pending</span>
                <Button size="sm" variant="ghost" onClick={() => run(remove.mutateAsync(f.id), 'Request cancelled')}>Cancel</Button>
              </Person>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default Friends;
