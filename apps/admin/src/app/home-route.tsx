import { useSession } from '~/features/auth/model/use-session';
import { HomePage } from '~/features/home/components/home-page/home-page';

/** Composes the home page with the signed-in user (features do not import each other). */
export function HomeRoute() {
  const { user } = useSession();
  return <HomePage displayName={user?.displayName ?? ''} userRole={user?.role} />;
}
