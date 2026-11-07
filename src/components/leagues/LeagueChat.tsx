import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { Send, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface Props {
  leagueId: string;
  userId: string;
  names: Record<string, string>;
}

/** Saved chat for league members; new messages arrive live. */
const LeagueChat = ({ leagueId, userId, names }: Props) => {
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const key = ['league-chat', leagueId];

  const { data: messages = [] } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('league_messages').select('*').eq('league_id', leagueId)
        .order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []).reverse();
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel(`league-chat-${leagueId}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'league_messages', filter: `league_id=eq.${leagueId}` },
        () => qc.invalidateQueries({ queryKey: ['league-chat', leagueId] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [leagueId, qc]);

  useEffect(() => { bottom.current?.scrollIntoView({ block: 'nearest' }); }, [messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setSending(true);
    const { error } = await supabase.from('league_messages').insert({ league_id: leagueId, user_id: userId, body });
    setSending(false);
    if (error) return toast.error("Couldn't send message");
    setText('');
    qc.invalidateQueries({ queryKey: key });
  };

  return (
    <Card>
      <CardHeader><CardTitle className="text-lg flex items-center gap-2"><MessageSquare className="w-5 h-5 text-primary" />League Chat</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div className="h-72 overflow-y-auto space-y-3 pr-1">
          {messages.length === 0 && <p className="text-sm text-muted-foreground">No messages yet. Share a trade idea.</p>}
          {messages.map((m) => {
            const mine = m.user_id === userId;
            return (
              <div key={m.id} className={cn('flex flex-col max-w-[85%]', mine ? 'ml-auto items-end' : 'items-start')}>
                <span className="text-[11px] text-muted-foreground">
                  {mine ? 'You' : names[m.user_id] || 'Trader'} · {formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}
                </span>
                <p className={cn('text-sm px-3 py-2 rounded-md break-words', mine ? 'bg-primary text-primary-foreground' : 'bg-secondary')}>{m.body}</p>
              </div>
            );
          })}
          <div ref={bottom} />
        </div>
        <form onSubmit={send} className="flex gap-2">
          <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Discuss trades and strategy…" />
          <Button type="submit" size="icon" disabled={sending || !text.trim()} aria-label="Send"><Send className="w-4 h-4" /></Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default LeagueChat;
