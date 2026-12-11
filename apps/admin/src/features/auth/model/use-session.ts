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

export interface Session {
  /** The signed-in user; null when signed out or when the session could not be loaded. */
  user: SessionUser | null;
  isLoading: boolean;
  /** Why the session could not be loaded (network, server); null when it loaded. */
  error: Error | null;
  retry: () => void;
  isRetrying: boolean;
}

export function useSession(): Session {
  const query = useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: loadSession,
    staleTime: Infinity,
  });
  return {
    user: query.data ?? null,
    isLoading: query.isPending,
    error: query.error,
    retry: () => void query.refetch(),
    isRetrying: query.isFetching,
  };
}
