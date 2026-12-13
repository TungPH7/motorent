import { Outlet } from 'react-router';
import { AppShell } from '~/components/layout/app-shell/app-shell';
import { LogoutDialog } from '~/features/auth/components/logout-dialog/logout-dialog';
import { useLogoutDialog } from '~/features/auth/components/logout-dialog/use-logout-dialog';
import { RequireAuth } from '~/features/auth/components/require-auth/require-auth';
import { useSession } from '~/features/auth/model/use-session';
import type { SessionUser } from '@motorent/contracts/auth';

function SignedInShell({ user }: { user: SessionUser }) {
  const logout = useLogoutDialog(user.id);
  return (
    <>
      <AppShell user={user} onLogout={logout.request}>
        <Outlet />
      </AppShell>
      <LogoutDialog
        open={logout.open}
        count={logout.count}
        onStay={logout.cancel}
        onLeave={logout.confirm}
      />
    </>
  );
}

function SignedIn() {
  const { user } = useSession();
  return user ? <SignedInShell user={user} /> : null;
}

/** Every page behind sign-in shares the shell. */
export function AuthenticatedLayout() {
  return (
    <RequireAuth>
      <SignedIn />
    </RequireAuth>
  );
}
