import { userListResponseSchema, type UserListResponse } from '@motorent/contracts/users';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '~/lib/http/api-client';

/** Under the users feature's own key, so its changes refresh this list too. */
const USER_OPTIONS_KEY = ['users', 'options'] as const;

/** Everyone with an account, for the owner's filters (who entered, who took the money). */
export function useUserOptions(enabled: boolean) {
  return useQuery({
    queryKey: USER_OPTIONS_KEY,
    queryFn: (): Promise<UserListResponse> =>
      apiFetch('/users', { schema: userListResponseSchema }),
    enabled,
  });
}
