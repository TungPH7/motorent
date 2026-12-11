import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { SESSION_QUERY_KEY } from '~/features/auth/model/session-query';
import { setSessionExpiredHandler } from '~/lib/http/api-client';

/**
 * When a refresh fails mid-use, forget the session and go to /login?next=<here>.
 * Registered once at the root of the routes.
 */
export function useSessionExpiry(): void {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const here = `${location.pathname}${location.search}`;

  useEffect(() => {
    setSessionExpiredHandler(() => {
      queryClient.setQueryData(SESSION_QUERY_KEY, null);
      if (location.pathname !== '/login') {
        void navigate(`/login?next=${encodeURIComponent(here)}`, { replace: true });
      }
    });
    return () => setSessionExpiredHandler(() => undefined);
  }, [queryClient, navigate, location.pathname, here]);
}
