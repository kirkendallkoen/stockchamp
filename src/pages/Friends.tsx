import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Search, UserPlus, Check, X, MessageSquare, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useFriends, useSearchPlayers, useFriendActions } from '@/hooks/useCompete';
import { useFollows, useFollowAction } from '@/hooks/useSocial';
import AppLayout from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const Person = ({ name, avatar, children }: { name: string; avatar: string | null; children: React.ReactNode }) => (
  <div className="flex flex-wrap items-center gap-3 py-4 border-b border-border/70 min-w-0">
    <Avatar className="w-10 h-10 border border-border"><AvatarImage src={avatar || undefined} /><AvatarFallback className="bg-secondary text-primary text-sm">{name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
    <span className="flex-1 min-w-20 truncate font-medium text-sm">{name}</span>
    <div className="flex flex-wrap items-center justify-end gap-2 ml-auto">{children}</div>
  </div>
);

const Friends = () => {
  const { user, loading } = useAuth();
  const [term, setTerm] = useState('');
  const { data: friends } = useFriends();
  const { data: results } = useSearchPlayers(term);
  const { add, accept, remove } = useFriendActions();
  const follows = useFollows();
  const follow = useFollowAction();

  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  const accepted = friends?.filter((f) => f.status === 'accepted') ?? [];
  const incoming = friends?.filter((f) => f.status === 'pending' && f.incoming) ?? [];
  const outgoing = friends?.filter((f) => f.status === 'pending' && !f.incoming) ?? [];
  const known = new Set(friends?.map((f) => f.other_id));

  const run = async (p: Promise<unknown>, ok: string) => {
    try { await p; toast.success(ok); } catch (e) { toast.error(e instanceof Error ? e.message : 'Something went wrong'); }
  };
  const socialActions = (id: string) => {
    const following = follows.data?.following.some(p => p.user_id === id) ?? false;
    return <div className="flex items-center gap-1">
      <Button size="sm" variant={following ? 'secondary' : 'outline'} disabled={follow.isPending || follows.isLoading || follows.isError} onClick={() => run(follow.mutateAsync({ id, following }), following ? 'Unfollowed player' : 'Following player')}>
        {following ? <UserCheck /> : <UserPlus />}{following ? 'Following' : 'Follow'}
      </Button>
      <Button size="icon" variant="ghost" asChild><Link to={`/messages/${id}`} aria-label="Message player" title="Message player"><MessageSquare /></Link></Button>
    </div>;
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl md:text-3xl font-semibold">Friends</h1>
          <Button variant="outline" asChild><Link to="/messages"><MessageSquare />Messages</Link></Button>
        </div>

        <section className="space-y-4 border-b border-border pb-8">
          <h2 className="text-sm font-medium text-muted-foreground">Find players by name</h2>
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Type a name…" className="pl-10 h-12 bg-card" />
            </div>
            {results?.map((p) => (
              <Person key={p.user_id} name={p.username || 'Trader'} avatar={p.avatar_url}>
                {socialActions(p.user_id)}
                {known.has(p.user_id) ? <span className="text-xs text-muted-foreground">Added</span> :
                  <Button size="sm" className="gap-1" onClick={() => run(add.mutateAsync(p.user_id), 'Friend request sent')}><UserPlus className="w-4 h-4" />Add</Button>}
              </Person>
            ))}
            {term.trim().length >= 2 && results?.length === 0 && <p className="text-sm text-muted-foreground">No players found.</p>}
          </div>
        </section>

        {follows.isError && <p role="alert" className="text-destructive">Could not load followers. <Button variant="link" onClick={() => follows.refetch()}>Try again</Button></p>}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Following ({follows.data?.following.length ?? 0})</h2>
          {follows.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : !follows.isError && !follows.data?.following.length && <p className="text-sm text-muted-foreground">Not following anyone yet.</p>}
          {follows.data?.following.map(p => <Person key={p.user_id} name={p.username || 'Trader'} avatar={p.avatar_url}>{socialActions(p.user_id)}</Person>)}
        </section>
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Followers ({follows.data?.followers.length ?? 0})</h2>
          {!follows.isLoading && !follows.isError && !follows.data?.followers.length && <p className="text-sm text-muted-foreground">No followers yet.</p>}
          {follows.data?.followers.map(p => <Person key={p.user_id} name={p.username || 'Trader'} avatar={p.avatar_url}>{socialActions(p.user_id)}</Person>)}
        </section>

        {incoming.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold mb-3">Requests</h2>
            <div>
              {incoming.map((f) => (
                <Person key={f.id} name={f.name} avatar={f.avatar_url}>
                  <Button size="icon" className="h-8 w-8" aria-label="Accept friend request" title="Accept friend request" onClick={() => run(accept.mutateAsync(f.id), `You and ${f.name} are friends`)}><Check className="w-4 h-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Decline friend request" title="Decline friend request" onClick={() => run(remove.mutateAsync(f.id), 'Request declined')}><X className="w-4 h-4" /></Button>
                </Person>
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="mb-4">
            <h2 className="text-lg font-semibold">My friends ({accepted.length})</h2>
            {outgoing.length > 0 && <p className="text-sm text-muted-foreground mt-1">{outgoing.length} request{outgoing.length > 1 ? 's' : ''} waiting for a reply</p>}
          </div>
          <div>
            {accepted.length ? accepted.map((f) => (
              <Person key={f.id} name={f.name} avatar={f.avatar_url}>
                {socialActions(f.other_id)}
                <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => run(remove.mutateAsync(f.id), 'Friend removed')}>Remove</Button>
              </Person>
            )) : <p className="text-sm text-muted-foreground">No friends yet. Search above to add some.</p>}
            {outgoing.map((f) => (
              <Person key={f.id} name={f.name} avatar={f.avatar_url}>
                <span className="text-xs text-muted-foreground">Pending</span>
                <Button size="sm" variant="ghost" onClick={() => run(remove.mutateAsync(f.id), 'Request cancelled')}>Cancel</Button>
              </Person>
            ))}
          </div>
        </section>
      </div>
    </AppLayout>
  );
};

export default Friends;
