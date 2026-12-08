import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SummaryWeek, Transaction, TransactionInput } from '@digital-bank/shared';
import { getJsonAuth, postJsonAuth } from '@/lib/apiClient';

export function useFamilyTransactionsQuery(childId?: string, limit = 20) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (childId) params.set('childId', childId);

  return useQuery({
    queryKey: ['familyTransactions', childId ?? 'all', limit],
    queryFn: () =>
      getJsonAuth<{ balances: Record<string, number>; transactions: Transaction[] }>(
        `/transactions?${params}`
      ),
    // Switching kids or page size keeps the old list on screen instead of flashing a spinner.
    placeholderData: keepPreviousData,
  });
}

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';

export function useSummaryQuery(childId?: string, weeks = 8) {
  const params = new URLSearchParams({ weeks: String(weeks), tz: timeZone });
  if (childId) params.set('childId', childId);

  return useQuery({
    queryKey: ['summary', childId ?? 'all', weeks],
    queryFn: () => getJsonAuth<{ weeks: SummaryWeek[] }>(`/transactions/summary?${params}`),
    placeholderData: keepPreviousData,
  });
}

/** Everything that shows money; refreshed after any change to it. */
export function invalidateMoney(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['familyTransactions'] }),
    queryClient.invalidateQueries({ queryKey: ['summary'] }),
  ]);
}

export function useCreateTransactionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ childId, input }: { childId: string; input: TransactionInput }) =>
      postJsonAuth<{ transaction: Transaction; balance: number }>(
        `/children/${childId}/transactions`,
        input
      ),
    // Returning the promise keeps isPending true until the dashboard data is fresh.
    onSuccess: () => invalidateMoney(queryClient),
  });
}
