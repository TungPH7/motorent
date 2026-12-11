import { Outlet } from 'react-router';
import { AppShell } from '~/components/layout/app-shell/app-shell';
import { RequireAuth } from '~/features/auth/components/require-auth/require-auth';
import { useLogout } from '~/features/auth/model/use-logout';
import { useSession } from '~/features/auth/model/use-session';

function SignedInShell() {
  const { user } = useSession();
  const logout = useLogout();
  if (!user) return null;
  return (
    <AppShell user={user} onLogout={logout}>
      <Outlet />
    </AppShell>
  );
}

/** Every page behind sign-in shares the shell. */
export function AuthenticatedLayout() {
  return (
    <RequireAuth>
      <SignedInShell />
    </RequireAuth>
  );
}
