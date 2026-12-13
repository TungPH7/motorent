import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AuthenticatedLayout } from '~/app/authenticated-layout';
import { enqueuePhoto, type NewQueuedPhoto } from '~/lib/photos/photo-queue';
import { apiUrl, signedInAs, staffUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';

const photo = (clientId: string): NewQueuedPhoto => ({
  clientId,
  ownerType: 'CONTRACT',
  kind: 'ODOMETER',
  ownerId: 'contract-1',
  bytes: new Uint8Array([0xff, 0xd8, 0xff]).buffer,
  takenAt: null,
  takenById: staffUser.id,
});

/** Signed in as staff; photos cannot be sent (they keep waiting); sign-outs are counted. */
function serve() {
  const logouts: number[] = [];
  mswServer.use(
    signedInAs(staffUser),
    http.post(apiUrl('/photos'), () => HttpResponse.json({ code: 'UNKNOWN' }, { status: 503 })),
    http.post(apiUrl('/auth/logout'), () => {
      logouts.push(1);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return logouts;
}

function renderShell() {
  return renderWithProviders(
    <Routes>
      <Route element={<AuthenticatedLayout />}>
        <Route path="/" element={<p>Trang chính</p>} />
      </Route>
      <Route path="/login" element={<p>Trang đăng nhập</p>} />
    </Routes>,
    { route: '/' },
  );
}

describe('LogoutDialog', () => {
  it('asks before signing out while photos wait', async () => {
    const logouts = serve();
    await enqueuePhoto(photo('a'));
    await enqueuePhoto(photo('b'));
    renderShell();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: translateVi('shell.logout') }));
    const dialog = await screen.findByRole('dialog', {
      name: translateVi('auth.logoutPending.title', { count: 2 }),
    });
    await user.click(
      within(dialog).getByRole('button', { name: translateVi('auth.logoutPending.stay') }),
    );
    expect(logouts).toHaveLength(0);
    expect(screen.getByText('Trang chính')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: translateVi('shell.logout') }));
    const again = await screen.findByRole('dialog');
    await user.click(
      within(again).getByRole('button', { name: translateVi('auth.logoutPending.leave') }),
    );
    await waitFor(() => expect(logouts).toHaveLength(1));
    expect(await screen.findByText('Trang đăng nhập')).toBeInTheDocument();
  });

  it('signs out at once with no photo waiting', async () => {
    const logouts = serve();
    renderShell();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: translateVi('shell.logout') }));
    await waitFor(() => expect(logouts).toHaveLength(1));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
