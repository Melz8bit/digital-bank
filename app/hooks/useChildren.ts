import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Child, CreateChildInput, UpdateChildInput } from '@digital-bank/shared';
import { deleteAuth, getJsonAuth, patchJsonAuth, postJsonAuth } from '@/lib/apiClient';
import { invalidateMoney } from '@/hooks/useTransactions';

export function useChildrenQuery() {
  return useQuery({
    queryKey: ['children'],
    queryFn: () => getJsonAuth<{ children: Child[] }>('/children'),
  });
}

function useChildMutation<TVars>(mutationFn: (vars: TVars) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['children'] }),
        invalidateMoney(queryClient),
      ]),
  });
}

export function useCreateChildMutation() {
  return useChildMutation((input: CreateChildInput) =>
    postJsonAuth<{ child: Child }>('/children', input)
  );
}

export function useUpdateChildMutation() {
  return useChildMutation(({ childId, input }: { childId: string; input: UpdateChildInput }) =>
    patchJsonAuth<{ child: Child }>(`/children/${childId}`, input)
  );
}

export function useArchiveChildMutation() {
  return useChildMutation((childId: string) => deleteAuth(`/children/${childId}`));
}
