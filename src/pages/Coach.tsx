import { useState, useRef, useEffect } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bot, Send, Plus, Trash2, MessageSquare } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type Msg = { role: 'user' | 'assistant'; content: string };
type Thread = { id: string; title: string; updated_at: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

const SUGGESTIONS = [
  'What should I buy with my cash?',
  'Is my portfolio too risky?',
  'Should I sell anything I own?',
  'Explain when to buy a put vs a call',
];

const Coach = () => {
  const { user, loading: authLoading } = useAuth();
  const { threadId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const threads = useQuery({
    queryKey: ['coach-threads', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await db.from('coach_threads').select('id,title,updated_at').order('updated_at', { ascending: false });
      if (error) throw error;
      return data as Thread[];
    },
  });

  const history = useQuery({
    queryKey: ['coach-messages', threadId],
    enabled: !!user && !!threadId,
    queryFn: async () => {
      const { data, error } = await db.from('coach_messages').select('role,content').eq('thread_id', threadId).order('created_at');
      if (error) throw error;
      return data as Msg[];
    },
  });

  useEffect(() => { setMessages(threadId ? history.data ?? [] : []); setError(''); }, [threadId, history.data]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [messages, loading]);
  useEffect(() => { if (!loading) inputRef.current?.focus(); }, [loading, threadId]);

  if (authLoading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  const save = async (tid: string, m: Msg) => {
    const { error } = await db.from('coach_messages').insert({ thread_id: tid, user_id: user.id, role: m.role, content: m.content });
    if (error) throw error;
  };

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || loading) return;
    const prev = messages;
    const next = [...prev, { role: 'user' as const, content: question }];
    setMessages(next); setText(''); setError(''); setLoading(true);
    try {
      let tid = threadId;
      if (!tid) {
        const { data, error } = await db.from('coach_threads').insert({ user_id: user.id, title: question.slice(0, 60) }).select('id').single();
        if (error) throw error;
        tid = data.id as string;
      }
      await save(tid, next[next.length - 1]);
      const { data, error: err } = await supabase.functions.invoke('ai-coach', { body: { messages: next.slice(-20) } });
      if (err || !data?.reply) throw new Error(data?.error ?? 'Wallie is unavailable right now. Try again.');
      const reply = { role: 'assistant' as const, content: data.reply as string };
      await save(tid, reply);
      await db.from('coach_threads').update({ updated_at: new Date().toISOString() }).eq('id', tid);
      qc.setQueryData(['coach-messages', tid], [...next, reply]);
      setMessages([...next, reply]);
      qc.invalidateQueries({ queryKey: ['coach-threads'] });
      if (tid !== threadId) navigate(`/coach/${tid}`, { replace: !threadId });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
      setMessages(prev); setText(question);
    } finally {
      setLoading(false);
    }
  };

  const remove = async (id: string) => {
    const { error } = await db.from('coach_threads').delete().eq('id', id);
    if (error) return toast.error('Could not delete chat');
    qc.invalidateQueries({ queryKey: ['coach-threads'] });
    if (id === threadId) navigate('/coach');
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Wallie — AI Coach</h1>
          <p className="text-muted-foreground">Ask what to buy, sell or learn. Wallie sees your portfolio, live prices and real news.</p>
        </div>
        <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
          <Card className="h-fit">
            <CardContent className="p-3 space-y-2">
              <Button className="w-full" variant="secondary" onClick={() => navigate('/coach')}><Plus className="w-4 h-4" /> New chat</Button>
              <div className="max-h-48 lg:max-h-[60vh] overflow-y-auto space-y-1">
                {threads.data?.length === 0 && <p className="text-xs text-muted-foreground px-2 py-1">No past chats yet.</p>}
                {threads.data?.map((t) => (
                  <div key={t.id} className={cn('group flex items-center gap-1 rounded-md', t.id === threadId ? 'bg-muted' : 'hover:bg-muted/50')}>
                    <button type="button" onClick={() => navigate(`/coach/${t.id}`)} className="flex-1 min-w-0 flex items-center gap-2 px-2 py-2 text-left text-sm">
                      <MessageSquare className="w-4 h-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{t.title}</span>
                    </button>
                    <button type="button" aria-label="Delete chat" onClick={() => remove(t.id)} className="p-2 text-muted-foreground hover:text-loss">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg"><Bot className="w-5 h-5 text-primary" /> Chat with Wallie</CardTitle>
              <CardDescription>Ideas for learning with fake money — not financial advice.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="min-h-[240px] max-h-[55vh] overflow-y-auto space-y-3">
                {messages.length === 0 && !history.isLoading && (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {SUGGESTIONS.map((s) => (
                      <Button key={s} variant="secondary" className="h-auto whitespace-normal text-left justify-start py-2" onClick={() => ask(s)}>{s}</Button>
                    ))}
                  </div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                    <div className={cn('max-w-[85%] rounded-md px-3 py-2 text-sm whitespace-pre-wrap break-words',
                      m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground')}>{m.content}</div>
                  </div>
                ))}
                {loading && <p className="text-sm text-muted-foreground">Wallie is thinking…</p>}
                <div ref={endRef} />
              </div>
              {error && <p className="text-sm text-loss">{error}</p>}
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
                <Input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Ask Wallie anything about trading…" />
                <Button type="submit" size="icon" disabled={loading || !text.trim()} aria-label="Ask"><Send className="w-4 h-4" /></Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
};

export default Coach;
