import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const directory = 'drizzle/migrations';
const file = readdirSync(directory).find(name => name.endsWith('_follows_and_private_messages.sql'));
if (!file) throw new Error('Social migration is missing');
const sql = readFileSync(`${directory}/${file}`, 'utf8');
const safetyFile = readdirSync(directory).find(name => name.endsWith('_social_safety_and_unread.sql'));
if (!safetyFile) throw new Error('Safety migration is missing');
const safety = readFileSync(`${directory}/${safetyFile}`, 'utf8');

describe('social privacy rules', () => {
  it('allows only the sender and recipient to read individual conversations', () => {
    expect(sql).toMatch(/CREATE POLICY "Only participants read private messages"[\s\S]*?FOR SELECT TO authenticated USING \(auth.uid\(\) = sender_id OR auth.uid\(\) = recipient_id\)/);
    expect(sql).not.toMatch(/GRANT[^;]*ON public\.direct_messages TO anon/);
  });
  it('requires messages to be sent as the signed-in player', () => {
    expect(sql).toMatch(/CREATE POLICY "Players send as themselves"[\s\S]*?WITH CHECK \(auth.uid\(\) = sender_id\)/);
  });
  it('requires follows to belong to the signed-in player', () => {
    expect(sql).toMatch(/CREATE POLICY "Players follow as themselves"[\s\S]*?WITH CHECK \(auth.uid\(\) = follower_id\)/);
  });
});

describe('social safety', () => {
  it('enforces blocks in both directions on sending', () => {
    expect(safety).toContain('(blocker_id = auth.uid() AND blocked_id = _other) OR (blocker_id = _other AND blocked_id = auth.uid())');
    expect(safety).toContain('WITH CHECK(auth.uid() = sender_id AND public.can_direct_message(recipient_id))');
  });
  it('only marks the signed-in recipient’s messages read', () => {
    expect(safety).toContain('WHERE recipient_id = auth.uid() AND sender_id = _other AND read_at IS NULL');
    expect(safety).toContain('WHERE recipient_id = auth.uid() AND read_at IS NULL GROUP BY sender_id');
  });
  it('keeps reports private to their reporter', () => {
    expect(safety).toContain('FOR SELECT TO authenticated USING(auth.uid() = reporter_id)');
    expect(safety).toContain('FOR INSERT TO authenticated WITH CHECK(auth.uid() = reporter_id)');
  });
});