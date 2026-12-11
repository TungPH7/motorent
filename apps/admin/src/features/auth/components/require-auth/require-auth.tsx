import type { Role } from '@motorent/contracts/roles';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useTranslations } from 'use-intl';
import { useSession } from '../../model/use-session';
import { ForbiddenPage } from '../forbidden-page/forbidden-page';
import { SessionError } from '../session-error/session-error';

export interface RequireAuthProps {
  /** Roles allowed in; any signed-in user when omitted. */
  roles?: readonly Role[];
  children: ReactNode;
}

/**
 * Signed out → /login?next=<here>; signed in with the wrong role → the forbidden page; the session could
 * not be loaded (network) → an error with a retry, never the sign-in page.
 */
export function RequireAuth({ roles, children }: RequireAuthProps) {
  const t = useTranslations('common');
  const { user, isLoading, error, retry, isRetrying } = useSession();
  const location = useLocation();

  if (isLoading) {
    return <p role="status">{t('loading')}</p>;
  }
  if (error) {
    return <SessionError error={error} onRetry={retry} isRetrying={isRetrying} />;
  }
  if (!user) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return <ForbiddenPage />;
  }
  return children;
}
