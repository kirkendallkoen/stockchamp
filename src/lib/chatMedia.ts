import { supabase } from '@/integrations/supabase/client';
import { CHAT_FILE_TYPES, MAX_CHAT_FILE_SIZE, type ChatAttachment, type StickerId } from '../../supabase/functions/_shared/chatMedia';
export { STICKERS, parseAttachment, attachmentLabel } from '../../supabase/functions/_shared/chatMedia';
export type { ChatAttachment, StickerId } from '../../supabase/functions/_shared/chatMedia';
export type MediaDraft = { file: File } | { sticker: StickerId } | null;

export async function validateChatFile(file: File) {
  if (!CHAT_FILE_TYPES.some(t => t === file.type)) throw new Error('Choose a JPG, PNG, WebP, or GIF image.');
  if (!file.size || file.size > MAX_CHAT_FILE_SIZE) throw new Error('Choose an image smaller than 5 MB.');
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const text = String.fromCharCode(...bytes);
  const valid = file.type === 'image/png' ? bytes[0] === 137 && text.slice(1, 4) === 'PNG'
    : file.type === 'image/jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    : file.type === 'image/gif' ? /^GIF8[79]a/.test(text)
    : text.startsWith('RIFF') && text.slice(8, 12) === 'WEBP';
  if (!valid) throw new Error('This file is not a supported image. Please choose another.');
}

export async function uploadChatMedia(draft: MediaDraft, owner: string, recipient?: string): Promise<ChatAttachment | null> {
  if (!draft) return null;
  if ('sticker' in draft) return { kind: 'sticker', id: draft.sticker };
  await validateChatFile(draft.file);
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[draft.file.type];
  const path = `${recipient ? `dm/${owner}/${recipient}` : `coach/${owner}`}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('chat-media').upload(path, draft.file, { contentType: draft.file.type, upsert: false });
  if (error) throw new Error('Could not upload this image. Please try again.');
  return { kind: draft.file.type === 'image/gif' ? 'gif' : 'image', path, name: draft.file.name.slice(0, 120) || 'Image' };
}

export async function discardChatMedia(a: ChatAttachment | null) {
  if (a && a.kind !== 'sticker') await supabase.storage.from('chat-media').remove([a.path]);
}