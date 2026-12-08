import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateFamilyInviteInput, InviteCode, InviteLookup, Me } from '@digital-bank/shared';
import { deleteAuth, getJson, getJsonAuth, postJsonAuth } from '@/lib/apiClient';

export function useMeQuery() {
  return useQuery({
    queryKey: ['me'],
    queryFn: () => getJsonAuth<{ me: Me }>('/auth/me'),
  });
}

/** Checks an invite before signup, so the join screen knows which form to show. */
export function useInviteLookupQuery(code: string | undefined) {
  return useQuery({
    queryKey: ['inviteLookup', code],
    queryFn: () => getJson<{ invite: InviteLookup }>(`/auth/invites/${encodeURIComponent(code!)}`),
    enabled: !!code,
    retry: false,
  });
}

// ---- grown-up invites (join this family) ----

export function useParentInvitesQuery() {
  return useQuery({
    queryKey: ['invites'],
    queryFn: () => getJsonAuth<{ invites: InviteCode[] }>('/family/invites'),
  });
}

export function useCreateParentInviteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => postJsonAuth<{ invite: InviteCode }>('/family/invites'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['invites'] }),
  });
}

export function useDeleteParentInviteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (inviteId: string) => deleteAuth(`/family/invites/${inviteId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['invites'] }),
  });
}

// ---- new-family invites (admins only) ----

export function useFamilyInvitesQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['familyInvites'],
    queryFn: () => getJsonAuth<{ invites: InviteCode[] }>('/admin/invites'),
    enabled,
  });
}

export function useCreateFamilyInviteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateFamilyInviteInput) =>
      postJsonAuth<{ invite: InviteCode }>('/admin/invites', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['familyInvites'] }),
  });
}

export function useDeleteFamilyInviteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (inviteId: string) => deleteAuth(`/admin/invites/${inviteId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['familyInvites'] }),
  });
}
