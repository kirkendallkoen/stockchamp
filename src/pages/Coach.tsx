import { useState, useRef, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { Bot, Send } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

type Msg = { role: 'user' | 'assistant'; content: string };

const SUGGESTIONS = [
  'What should I buy with my cash?',
  'Is my portfolio too risky?',
  'Should I sell anything I own?',
  'Explain when to buy a put vs a call',
];

const Coach = () => {
  const { user, loading: authLoading } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [messages, loading]);

  if (authLoading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || loading) return;
    const next = [...messages, { role: 'user' as const, content: question }];
    setMessages(next); setText(''); setError(''); setLoading(true);
    const { data, error: err } = await supabase.functions.invoke('ai-coach', { body: { messages: next.slice(-20) } });
    setLoading(false);
    if (err || !data?.reply) {
      setError(data?.error ?? 'Coach is unavailable right now. Try again.');
      setMessages(messages); setText(question);
      return;
    }
    setMessages([...next, { role: 'assistant', content: data.reply }]);
  };

  return (
    <AppLayout>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-3xl font-bold">AI Coach</h1>
          <p className="text-muted-foreground">Ask what to buy, sell or learn. Coach sees your virtual portfolio and real prices.</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><Bot className="w-5 h-5 text-primary" /> Chat with Coach</CardTitle>
            <CardDescription>Ideas for learning with fake money — not financial advice.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="min-h-[240px] max-h-[55vh] overflow-y-auto space-y-3">
              {messages.length === 0 && (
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
              {loading && <p className="text-sm text-muted-foreground">Coach is thinking…</p>}
              <div ref={endRef} />
            </div>
            {error && <p className="text-sm text-loss">{error}</p>}
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
              <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Ask Coach anything about trading…" />
              <Button type="submit" size="icon" disabled={loading || !text.trim()} aria-label="Ask"><Send className="w-4 h-4" /></Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default Coach;
