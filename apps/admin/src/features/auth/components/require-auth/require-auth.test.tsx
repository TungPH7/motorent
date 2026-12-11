import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LocationProbe } from '~/testing/location-probe';
import { signedInAs, staffUser } from '~/testing/msw/handlers';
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
});
