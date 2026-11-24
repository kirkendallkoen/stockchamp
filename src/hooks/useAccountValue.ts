import { useProfile } from '@/hooks/useProfile';
import { useHoldings } from '@/hooks/useHoldings';
import { useOptions } from '@/hooks/useOptions';
import { useLivePrices } from '@/hooks/useStockApi';
import { accountValue } from '@/lib/accountValue';

export function useAccountValue() {
  const profile = useProfile();
  const holdings = useHoldings();
  const options = useOptions();
  const { prices } = useLivePrices();
  const value = accountValue(Number(profile.data?.cash_balance), holdings.data ?? [], options.data ?? [], prices);
  const ready = !!profile.data && holdings.data !== undefined && options.data !== undefined && value.complete;
  return { ...value, total: ready ? value.total : null, investments: ready ? value.investments : null, ready };
}