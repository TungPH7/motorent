import type { SessionUser } from '@motorent/contracts/auth';
import { useQuery } from '@tanstack/react-query';
import { ApiError } from '~/lib/http/api-error';
import { authApi } from '../api/auth-api';
import { SESSION_QUERY_KEY } from './session-query';

async function loadSession(): Promise<SessionUser | null> {
  try {
    return await authApi.me();
  } catch (error) {
    // Signed out is an answer, not an error.
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/** The signed-in user, or null when signed out. */
export function useSession(): { user: SessionUser | null; isLoading: boolean } {
  const query = useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: loadSession,
    staleTime: Infinity,
  });
  return { user: query.data ?? null, isLoading: query.isPending };
}
