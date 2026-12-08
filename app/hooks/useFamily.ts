import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ChangePasswordInput,
  ChangePinInput,
  Family,
  InviteCode,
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

export function useInvitesQuery() {
  return useQuery({
    queryKey: ['invites'],
    queryFn: () => getJsonAuth<{ invites: InviteCode[] }>('/family/invites'),
  });
}

export function useCreateInviteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => postJsonAuth<{ invite: InviteCode }>('/family/invites'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['invites'] }),
  });
}

export function useDeleteInviteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (inviteId: string) => deleteAuth(`/family/invites/${inviteId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['invites'] }),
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
