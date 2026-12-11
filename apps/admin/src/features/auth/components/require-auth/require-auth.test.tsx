import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LocationProbe } from '~/testing/location-probe';
import { apiUrl, ownerUser, signedInAs, staffUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { RequireAuth } from './require-auth';

function renderUsersRoute() {
  return renderWithProviders(
    <Routes>
      <Route
        path="/users"
        element={
          <RequireAuth roles={['OWNER']}>
            <p>Danh sách</p>
          </RequireAuth>
        }
      />
      <Route path="/login" element={<LocationProbe />} />
    </Routes>,
    { route: '/users' },
  );
}

describe('RequireAuth', () => {
  it('shows the forbidden page to staff on /users', async () => {
    mswServer.use(signedInAs(staffUser));
    renderUsersRoute();
    expect(await screen.findByText('Bạn không có quyền mở trang này.')).toBeInTheDocument();
    expect(screen.queryByText('Danh sách')).toBeNull();
  });

  it('sends a signed-out visitor to /login?next=/users', async () => {
    renderUsersRoute();
    expect(await screen.findByTestId('location')).toHaveTextContent('/login?next=%2Fusers');
  });

  it('offers a retry instead of signing out when the session cannot be loaded', async () => {
    mswServer.use(http.get(apiUrl('/auth/me'), () => HttpResponse.error()));
    renderUsersRoute();
    expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được máy chủ');
    expect(screen.queryByTestId('location')).toBeNull();

    mswServer.use(signedInAs(ownerUser));
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Danh sách')).toBeInTheDocument();
  });
});
