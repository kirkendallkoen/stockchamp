export const STICKERS = [
  { id: 'bullish', label: 'Bullish' },
  { id: 'bearish', label: 'Bearish' },
  { id: 'nice-trade', label: 'Nice trade' },
  { id: 'diamond-hands', label: 'Diamond hands' },
  { id: 'learning', label: 'Still learning' },
  { id: 'celebrate', label: 'Celebrate' },
] as const;

export type StickerId = typeof STICKERS[number]['id'];
export type ChatAttachment = { kind: 'sticker'; id: StickerId } | { kind: 'image' | 'gif'; path: string; name: string };
export const MAX_CHAT_FILE_SIZE = 5 * 1024 * 1024;
export const CHAT_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;

export function parseAttachment(value: unknown): ChatAttachment | null {
  if (!value || typeof value !== 'object') return null;
  const a = value as Record<string, unknown>;
  if (a.kind === 'sticker' && STICKERS.some(s => s.id === a.id)) return { kind: 'sticker', id: a.id as StickerId };
  if ((a.kind === 'image' || a.kind === 'gif') && typeof a.path === 'string' && typeof a.name === 'string'
    && a.name.length > 0 && a.name.length <= 120 && /^(coach\/[0-9a-f-]{36}|dm\/[0-9a-f-]{36}\/[0-9a-f-]{36})\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(a.path)) {
    return { kind: a.kind, path: a.path, name: a.name };
  }
  return null;
}

export function attachmentLabel(a: ChatAttachment) {
  return a.kind === 'sticker' ? STICKERS.find(s => s.id === a.id)!.label + ' sticker' : a.kind === 'gif' ? 'GIF' : 'Image';
}

export function isOwnCoachAttachment(a: ChatAttachment, userId: string) {
  return a.kind === 'sticker' || a.path.startsWith(`coach/${userId}/`);
}