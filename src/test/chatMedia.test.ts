import { describe, expect, it, vi } from 'vitest';
import { attachmentLabel, parseAttachment, isOwnCoachAttachment } from '../../supabase/functions/_shared/chatMedia';
import { validateChatFile, uploadChatMedia } from '@/lib/chatMedia';

const { upload } = vi.hoisted(() => ({ upload: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { storage: { from: () => ({ upload }) } } }));
const owner = '11111111-1111-4111-8111-111111111111';
const recipient = '22222222-2222-4222-8222-222222222222';
const image = { kind: 'image' as const, path: `coach/${owner}/33333333-3333-4333-8333-333333333333.png`, name: 'Chart.png' };
describe('private chat attachments', () => {
  it('accepts the built-in stickers and refuses unknown stickers and external URLs', () => {
    expect(parseAttachment({ kind: 'sticker', id: 'bullish' })).toEqual({ kind: 'sticker', id: 'bullish' });
    expect(attachmentLabel({ kind: 'sticker', id: 'bullish' })).toBe('Bullish sticker');
    expect(parseAttachment({ kind: 'sticker', id: 'unknown' })).toBeNull();
    expect(parseAttachment({ ...image, path: 'https://example.com/private.png' })).toBeNull();
  });
  it('Wallie accepts only the player’s own images, not another person’s or friend-chat media', () => {
    expect(isOwnCoachAttachment(image, owner)).toBe(true);
    expect(isOwnCoachAttachment(image, recipient)).toBe(false);
    expect(isOwnCoachAttachment({ ...image, path: `dm/${owner}/${recipient}/33333333-3333-4333-8333-333333333333.png` }, owner)).toBe(false);
  });
  it('rejects unsupported and oversized files before upload', async () => {
    await expect(validateChatFile(new File(['<svg/>'], 'unsafe.svg', { type: 'image/svg+xml' }))).rejects.toThrow('JPG, PNG');
    await expect(validateChatFile(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'huge.png', { type: 'image/png' }))).rejects.toThrow('5 MB');
    expect(upload).not.toHaveBeenCalled();
  });
  it('sends stickers without uploading files', async () => {
    expect(await uploadChatMedia({ sticker: 'celebrate' }, owner, recipient)).toEqual({ kind: 'sticker', id: 'celebrate' });
    expect(upload).not.toHaveBeenCalled();
  });
});