import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp, TrendingDown, BadgeCheck, Diamond, BookOpen, PartyPopper, ImagePlus, Sticker, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { STICKERS, parseAttachment, validateChatFile, type ChatAttachment, type StickerId, type MediaDraft } from '@/lib/chatMedia';

const icons = { bullish: TrendingUp, bearish: TrendingDown, 'nice-trade': BadgeCheck, 'diamond-hands': Diamond, learning: BookOpen, celebrate: PartyPopper };

export function TradingSticker({ id }: { id: StickerId }) {
  const Icon = icons[id];
  const label = STICKERS.find(s => s.id === id)!.label;
  return <div role="img" aria-label={`${label} sticker`} className="inline-flex flex-col items-center gap-2 rounded-xl border-2 border-primary/40 bg-background px-5 py-4 text-primary shadow-sm">
    <Icon className="h-10 w-10" strokeWidth={1.6} /><span className="text-xs font-semibold uppercase tracking-wider">{label}</span>
  </div>;
}

function BlobImage({ blob, name }: { blob: Blob; name: string }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => { const value = URL.createObjectURL(blob); setUrl(value); setFailed(false); return () => URL.revokeObjectURL(value); }, [blob]);
  return failed ? <p role="status" className="text-xs">Image could not be displayed.</p> : url ? <img src={url} alt={name} onError={() => setFailed(true)} className="max-h-64 max-w-full rounded-md object-contain" /> : null;
}

export function ChatMedia({ value }: { value: unknown }) {
  const a = parseAttachment(value);
  const { user } = useAuth();
  const path = a && a.kind !== 'sticker' ? a.path : undefined;
  const media = useQuery({ queryKey: ['chat-media', user?.id, path], enabled: !!user && !!path, staleTime: 5 * 60 * 1000, retry: 1,
    queryFn: async () => { const { data, error } = await supabase.storage.from('chat-media').download(path!); if (error) throw error; return data; },
  });
  if (!a) return null;
  if (a.kind === 'sticker') return <TradingSticker id={a.id} />;
  return <div className="my-1 min-w-0">{media.isLoading ? <p className="text-xs">Loading image…</p> : media.isError ? <p role="status" className="text-xs">Image unavailable. <button type="button" className="underline" onClick={() => media.refetch()}>Retry image</button></p> : media.data ? <BlobImage blob={media.data} name={a.name} /> : null}</div>;
}

export function ChatMediaPicker({ value, onChange, disabled }: { value: MediaDraft; onChange: (value: MediaDraft) => void; disabled?: boolean }) {
  const image = useRef<HTMLInputElement>(null);
  const gif = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const pick = async (file?: File) => { if (!file) return; try { await validateChatFile(file); onChange({ file }); } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not select image'); } };
  return <div className="space-y-2 min-w-0">
    {value && <div className="flex items-start gap-2 rounded-md border border-border bg-secondary/40 p-2 max-w-full">
      <div className="min-w-0 max-w-48">{'sticker' in value ? <TradingSticker id={value.sticker} /> : <><BlobImage blob={value.file} name={value.file.name} /><p className="text-xs truncate mt-1">{value.file.name}</p></>}</div>
      <Button type="button" variant="ghost" size="icon" aria-label="Remove attachment" disabled={disabled} onClick={() => onChange(null)}><X className="h-4 w-4" /></Button>
    </div>}
    <div className="flex items-center gap-1 flex-wrap">
      <input ref={image} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Image file" className="hidden" disabled={disabled} onChange={e => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={gif} type="file" accept="image/gif" aria-label="GIF file" className="hidden" disabled={disabled} onChange={e => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
      <Button type="button" variant="ghost" size="sm" aria-label="Attach image" disabled={disabled} onClick={() => image.current?.click()}><ImagePlus className="h-4 w-4" />Image</Button>
      <Button type="button" variant="ghost" size="sm" aria-label="Attach GIF" disabled={disabled} onClick={() => gif.current?.click()}>GIF</Button>
      <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><Button type="button" variant="ghost" size="sm" aria-label="Choose sticker" disabled={disabled}><Sticker className="h-4 w-4" />Stickers</Button></PopoverTrigger>
        <PopoverContent className="w-72" align="start"><p className="text-sm font-medium mb-3">Trading stickers</p><div className="grid grid-cols-2 gap-2">{STICKERS.map(s => <button key={s.id} type="button" aria-label={`Choose ${s.label} sticker`} className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" onClick={() => { onChange({ sticker: s.id }); setOpen(false); }}><TradingSticker id={s.id} /></button>)}</div></PopoverContent>
      </Popover><span className="text-[11px] text-muted-foreground">Up to 5 MB</span>
    </div>
  </div>;
}