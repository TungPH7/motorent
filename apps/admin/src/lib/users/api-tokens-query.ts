import type { CreateApiTokenRequest } from '@motorent/contracts/api-tokens';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiTokensApi } from './api-tokens-api';

/** Under the users key, so saving the account (which can revoke its tokens) refreshes the list. */
export const tokensKey = (userId: string) => ['users', 'tokens', userId] as const;

export function useApiTokens(userId: string) {
  return useQuery({ queryKey: tokensKey(userId), queryFn: () => apiTokensApi.list(userId) });
}

/**
 * Creates a token. The answer holds the secret, so it is never kept in the query cache: the
 * mutation is dropped at once (`gcTime: 0`) and the caller keeps the secret in its own state.
 */
export function useCreateApiToken(userId: string) {
  const client = useQueryClient();
  return useMutation({
    gcTime: 0,
    mutationFn: (body: CreateApiTokenRequest) => apiTokensApi.create(userId, body),
    onSuccess: () => client.invalidateQueries({ queryKey: tokensKey(userId) }),
  });
}

export function useRevokeApiToken(userId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (tokenId: string) => apiTokensApi.revoke(userId, tokenId),
    onSuccess: () => client.invalidateQueries({ queryKey: tokensKey(userId) }),
  });
}
