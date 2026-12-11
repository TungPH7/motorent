import type { UserSummary } from '@motorent/contracts/users';
import { useQuery } from '@tanstack/react-query';
import { usersApi } from '../api/users-api';
import { USERS_QUERY_KEY } from './users-query';

export function useUsers() {
  return useQuery({ queryKey: USERS_QUERY_KEY, queryFn: usersApi.list });
}

/** One account, read from the list (the shop has a handful). */
export function useUser(id: string | undefined): {
  user: UserSummary | undefined;
  isLoading: boolean;
} {
  const query = useUsers();
  return { user: query.data?.data.find((u) => u.id === id), isLoading: query.isPending };
}
