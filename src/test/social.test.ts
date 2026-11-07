import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const directory = 'drizzle/migrations';
const file = readdirSync(directory).find(name => name.endsWith('_follows_and_private_messages.sql'));
if (!file) throw new Error('Social migration is missing');
const sql = readFileSync(`${directory}/${file}`, 'utf8');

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