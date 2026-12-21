import { Navigate } from 'react-router';
import { useSession } from '~/features/auth/model/use-session';
import { HomePage } from '~/features/home/components/home-page/home-page';

/** Composes the home page with the signed-in user (features do not import each other). */
export function HomeRoute() {
  const { user } = useSession();
  if (user?.role === 'WRITER') return <Navigate to="/content" replace />;
  return <HomePage displayName={user?.displayName ?? ''} userRole={user?.role} />;
}
