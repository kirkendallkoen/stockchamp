import { supabase } from '@/integrations/supabase/client';

export class MarketSessionError extends Error {
  constructor() {
    super('Please sign in again to load market data.');
    this.name = 'MarketSessionError';
  }
}

/** Never fall back to the public key when a player's session is missing. */
export async function invokeStockApi<T>(body: unknown): Promise<T> {
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !session?.access_token) throw new MarketSessionError();

  const invoke = (token: string) => supabase.functions.invoke('stock-api', {
    body, headers: { Authorization: `Bearer ${token}` },
  });
  let result = await invoke(session.access_token);
  if (result.error?.context?.status === 401) {
    const { data, error } = await supabase.auth.refreshSession();
    if (error || !data.session?.access_token) throw new MarketSessionError();
    result = await invoke(data.session.access_token);
    if (result.error?.context?.status === 401) throw new MarketSessionError();
  }
  if (result.error) throw result.error;
  return result.data as T;
}

export const retryMarketData = (failures: number, error: Error) =>
  !(error instanceof MarketSessionError) && failures < 2;