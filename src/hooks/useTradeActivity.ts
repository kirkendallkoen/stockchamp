import { useTransactions } from '@/hooks/useTransactions';
import { useOptions } from '@/hooks/useOptions';
import { tradeActivity } from '@/lib/tradeActivity';

export function useTradeActivity() {
  const stocks = useTransactions();
  const options = useOptions();
  return { data: tradeActivity(stocks.data ?? [], options.data ?? []),
    isLoading: stocks.isLoading || options.isLoading, isError: stocks.isError || options.isError,
    refetch: () => Promise.all([stocks.refetch(), options.refetch()]) };
}