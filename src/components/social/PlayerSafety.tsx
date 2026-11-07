import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Ban, Flag } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useMessageSafety } from '@/hooks/useSocial';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

export default function PlayerSafety({ otherId }: { otherId: string }) {
  const { user } = useAuth();
  const safety = useMessageSafety(otherId);
  const qc = useQueryClient();
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('Harassment');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const toggleBlock = async () => {
    if (!user || !safety.data) return;
    if (!safety.data.blocked && !window.confirm('Block this player? Neither of you will be able to send messages to the other.')) return;
    setBusy(true);
    try {
      const result = safety.data.blocked
        ? await supabase.from('player_blocks').delete().eq('blocker_id', user.id).eq('blocked_id', otherId)
        : await supabase.from('player_blocks').insert({ blocker_id: user.id, blocked_id: otherId });
      if (result.error) throw result.error;
      qc.invalidateQueries({ queryKey: ['message-safety'] });
      toast.success(safety.data.blocked ? 'Player unblocked' : 'Player blocked');
    } catch { toast.error('Could not update block. Please try again.'); }
    finally { setBusy(false); }
  };
  const report = async (e: React.FormEvent) => {
    e.preventDefault(); if (!user) return;
    setBusy(true);
    const { error } = await supabase.from('player_reports').insert({ reporter_id: user.id, reported_id: otherId, reason, details: details.trim() });
    setBusy(false);
    if (error) return toast.error('Could not save report. Please try again.');
    toast.success('Report saved'); setReporting(false); setDetails('');
  };
  return <>
    <div className="flex gap-1 shrink-0">
      <Button variant="ghost" size="icon" title={safety.data?.blocked ? 'Unblock player' : 'Block player'} aria-label={safety.data?.blocked ? 'Unblock player' : 'Block player'} disabled={busy || !safety.data} onClick={toggleBlock}><Ban /></Button>
      <Button variant="ghost" size="icon" title="Report player" aria-label="Report player" onClick={() => setReporting(true)}><Flag /></Button>
    </div>
    <Dialog open={reporting} onOpenChange={setReporting}>
      <DialogContent>
        <DialogHeader><DialogTitle>Report player</DialogTitle><DialogDescription>Your report is saved privately. Block the player to stop further messages.</DialogDescription></DialogHeader>
        <form className="space-y-4" onSubmit={report}>
          <fieldset className="space-y-2"><legend className="text-sm font-medium mb-2">Reason</legend>
            {['Harassment', 'Spam', 'Scam or impersonation', 'Other'].map(option => <label key={option} className="flex items-center gap-2 text-sm"><input type="radio" name="reason" value={option} checked={reason === option} onChange={() => setReason(option)} />{option}</label>)}
          </fieldset>
          <Textarea aria-label="Report details" placeholder="Additional details (optional)" maxLength={2000} value={details} onChange={e => setDetails(e.target.value)} />
          <Button type="submit" disabled={busy}>Submit report</Button>
        </form>
      </DialogContent>
    </Dialog>
  </>;
}