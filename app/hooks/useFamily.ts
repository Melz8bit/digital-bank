import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ChangePasswordInput,
  ChangePinInput,
  Family,
  ParentSummary,
  UpdateFamilyInput,
} from '@digital-bank/shared';
import { deleteAuth, getJsonAuth, patchJsonAuth, postJsonAuth } from '@/lib/apiClient';

export function useFamilyQuery() {
  return useQuery({
    queryKey: ['family'],
    queryFn: () => getJsonAuth<{ family: Family }>('/family'),
  });
}

export function useUpdateFamilyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateFamilyInput) => patchJsonAuth<{ family: Family }>('/family', input),
    onSuccess: (data) => queryClient.setQueryData(['family'], data),
  });
}

export function useParentsQuery() {
  return useQuery({
    queryKey: ['parents'],
    queryFn: () => getJsonAuth<{ parents: ParentSummary[] }>('/family/parents'),
  });
}

export function useRemoveParentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (parentId: string) => deleteAuth(`/family/parents/${parentId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['parents'] }),
  });
}

export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) =>
      postJsonAuth<{ message: string }>('/auth/password', input),
  });
}

export function useChangePinMutation() {
  return useMutation({
    mutationFn: (input: ChangePinInput) => postJsonAuth<{ message: string }>('/pin/change', input),
  });
}
