import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ArrowLeft, MessageSquare, Send, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useConversation, useInbox, useUnreadMessages, useMessageSafety } from '@/hooks/useSocial';
import PlayerSafety from '@/components/social/PlayerSafety';
import { supabase } from '@/integrations/supabase/client';
import AppLayout from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { ChatMedia, ChatMediaPicker } from '@/components/chat/ChatMedia';
import { uploadChatMedia, discardChatMedia, attachmentLabel, parseAttachment, type MediaDraft, type ChatAttachment } from '@/lib/chatMedia';

const Messages = () => {
  const { user, loading } = useAuth();
  const { userId } = useParams();
  const validId = userId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId) ? userId : undefined;
  const { data: inbox = [], isLoading: inboxLoading, isError: inboxError } = useInbox();
  const conversation = useConversation(validId);
  const unread = useUnreadMessages();
  const safety = useMessageSafety(validId);
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [media, setMedia] = useState<MediaDraft>(null);
  const sendLock = useRef(false);
  const bottom = useRef<HTMLDivElement>(null);
  const person = useQuery({
    queryKey: ['message-person', validId], enabled: !!validId && !!user,
    queryFn: async () => {
      if (!validId) return null;
      const { data, error } = await supabase.rpc('get_player_profiles', { _user_ids: [validId] });
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });
  useEffect(() => { setText(''); setMedia(null); }, [validId]);
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'nearest' }); }, [conversation.data?.length]);
  useEffect(() => {
    if (!validId || !conversation.data?.length) return;
    const markRead = () => {
      if (document.visibilityState !== 'visible') return;
      supabase.rpc('mark_conversation_read', { _other: validId }).then(({ error }) => {
        if (!error) qc.invalidateQueries({ queryKey: ['message-unread'] });
      });
    };
    markRead();
    document.addEventListener('visibilitychange', markRead);
    return () => document.removeEventListener('visibilitychange', markRead);
  }, [validId, conversation.dataUpdatedAt, qc]);
  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['direct-messages'] });
    qc.invalidateQueries({ queryKey: ['message-inbox'] });
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validId || (!text.trim() && !media) || sendLock.current || !safety.data?.canSend) return;
    sendLock.current = true;
    setSending(true);
    let attachment: ChatAttachment | null = null;
    try {
      attachment = await uploadChatMedia(media, user.id, validId);
      const { error } = await supabase.from('direct_messages').insert({ sender_id: user.id, recipient_id: validId, body: text.trim() || (attachment ? `[${attachmentLabel(attachment)}]` : ''), attachment });
      if (error) throw error;
      setText(''); setMedia(null); refresh();
    } catch (e) { await discardChatMedia(attachment); toast.error(e instanceof Error ? e.message : 'Could not send your message. Please try again.'); }
    finally { sendLock.current = false; setSending(false); }
  };
  const remove = async (id: string) => {
    if (!window.confirm('Delete this message for both people?')) return;
    const { error } = await supabase.from('direct_messages').delete().eq('id', id).eq('sender_id', user.id);
    if (error) toast.error('Could not delete message'); else { await discardChatMedia(parseAttachment(conversation.data?.find(m => m.id === id)?.attachment)); refresh(); }
  };

  return <AppLayout>
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl md:text-3xl font-bold">Messages</h1>
        <Button variant="outline" asChild><Link to="/friends"><UserPlus />Find people</Link></Button>
      </div>
      <div className="grid md:grid-cols-[260px_minmax(0,1fr)] border border-border rounded-lg overflow-hidden bg-card">
        <aside className={cn('min-w-0 md:block p-4 md:border-r border-border bg-background/40', validId && 'hidden')}>
          <h2 className="text-xs uppercase tracking-widest font-medium text-muted-foreground mb-5">Conversations</h2>
          {inboxLoading && <p className="text-sm text-muted-foreground">Loading conversations…</p>}
          {inboxError && <p role="alert" className="text-sm text-destructive">Could not load conversations.</p>}
          {!inboxLoading && !inboxError && !inbox.length && <p className="text-sm text-muted-foreground">No conversations yet.</p>}
          <div className="space-y-1">{inbox.map(p => <Link key={p.other_id} to={`/messages/${p.other_id}`} className={cn('flex gap-3 p-3 rounded-md min-w-0', validId === p.other_id ? 'bg-secondary' : 'hover:bg-secondary/50')}>
            <Avatar className="h-9 w-9 shrink-0"><AvatarImage src={p.avatar_url || undefined} /><AvatarFallback>{(p.username || 'T').slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
            <div className="min-w-0"><p className="font-medium truncate">{p.username || 'Trader'}</p><p className="text-xs text-muted-foreground truncate">{p.sender_id === user.id ? 'You: ' : ''}{p.body}</p></div>
            {!!unread.data?.find(m => m.other_id === p.other_id)?.unread && <span className="ml-auto self-center shrink-0 rounded-full bg-primary text-primary-foreground px-2 text-xs" aria-label="Unread messages">{unread.data.find(m => m.other_id === p.other_id)?.unread}</span>}
          </Link>)}</div>
        </aside>
        <section className="min-w-0 p-4 sm:p-5">
          {!userId ? <div className="min-h-80 flex flex-col items-center justify-center text-muted-foreground"><div className="p-4 mb-4 rounded-full bg-secondary"><MessageSquare className="h-6 w-6 text-primary" strokeWidth={1.5} /></div><p className="text-sm">Select a conversation</p></div> :
            !validId || validId === user.id || (!person.isLoading && !person.data) ? <p role="alert">This player is unavailable.</p> : <>
              <div className="flex items-center gap-3 border-b border-border pb-3">
                <Button variant="ghost" size="icon" asChild><Link to="/messages" aria-label="Back to conversations"><ArrowLeft /></Link></Button>
                <Avatar className="h-9 w-9"><AvatarImage src={person.data?.avatar_url || undefined} /><AvatarFallback>{(person.data?.username || 'T').slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                <h2 className="font-semibold truncate flex-1 min-w-0">{person.data?.username || 'Trader'}</h2>
                <PlayerSafety otherId={validId} />
              </div>
              <div className="h-[40vh] min-h-48 max-h-[520px] overflow-y-auto space-y-5 py-5" aria-live="polite">
                {conversation.isLoading && <p className="text-sm text-muted-foreground">Loading messages…</p>}
                {conversation.isError && <p role="alert" className="text-destructive">Could not load messages. <Button variant="link" onClick={() => conversation.refetch()}>Try again</Button></p>}
                {!conversation.isLoading && !conversation.isError && !conversation.data?.length && <p className="text-sm text-muted-foreground">No messages yet.</p>}
                {conversation.data?.map(m => <div key={m.id} className={cn('flex flex-col max-w-[85%]', m.sender_id === user.id ? 'ml-auto items-end' : 'items-start')}>
                  <div className={cn('rounded-md px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] border min-w-0 max-w-full', m.sender_id === user.id ? 'bg-primary/10 border-primary/20 text-foreground' : 'bg-secondary border-border text-secondary-foreground')}><ChatMedia value={m.attachment} />{!m.attachment || !m.body.startsWith('[') ? <p>{m.body}</p> : null}</div>
                  <div className="flex items-center gap-2 mt-1"><time dateTime={m.created_at} title={format(new Date(m.created_at), 'PPpp')} className="text-[11px] text-muted-foreground">{format(new Date(m.created_at), 'MMM d, h:mm a')}</time>
                    {m.sender_id === user.id && <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground" aria-label="Delete message" title="Delete message" onClick={() => remove(m.id)}><Trash2 className="h-3 w-3" /></Button>}
                  </div>
                </div>)}<div ref={bottom} />
              </div>
              {safety.data && !safety.data.canSend && <p role="status" className="text-sm text-muted-foreground mb-3">{safety.data.blocked ? 'You blocked this player.' : 'Messaging is unavailable for this player.'}</p>}
              <form onSubmit={send} className="space-y-2 border-t border-border pt-3">
                <ChatMediaPicker value={media} onChange={setMedia} disabled={sending || !safety.data?.canSend} />
                <div className="flex items-end gap-2">
                <Textarea aria-label="Message" placeholder="Write a message…" value={text} onChange={e => setText(e.target.value)} maxLength={2000} className="min-h-16 max-h-40 resize-none bg-background/50" disabled={sending || !safety.data?.canSend} />
                <Button type="submit" size="icon" className="shrink-0" aria-label="Send message" title="Send message" disabled={sending || (!text.trim() && !media) || !person.data || conversation.isError || !safety.data?.canSend}><Send /></Button>
                </div>
              </form>
            </>}
        </section>
      </div>
    </div>
  </AppLayout>;
};
export default Messages;