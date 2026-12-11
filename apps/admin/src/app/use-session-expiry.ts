import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { loginUrl } from '~/features/auth/model/login-url';
import { SESSION_QUERY_KEY } from '~/features/auth/model/session-query';
import { setSessionExpiredHandler } from '~/lib/http/api-client';

/**
 * When a refresh fails mid-use, go to /login?next=<here>&expired=1; the login page then forgets the
 * session. Clearing it here instead would re-render this page first (react-query updates are urgent,
 * router updates are transitions), and RequireAuth would redirect without the notice.
 * Registered once at the root of the routes.
 */
export function useSessionExpiry(): void {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const here = `${location.pathname}${location.search}`;

  useEffect(() => {
    setSessionExpiredHandler(() => {
      if (location.pathname === '/login') {
        queryClient.setQueryData(SESSION_QUERY_KEY, null);
        return;
      }
      void navigate(loginUrl(here, { expired: true }), { replace: true });
    });
    return () => setSessionExpiredHandler(() => undefined);
  }, [queryClient, navigate, location.pathname, here]);
}
