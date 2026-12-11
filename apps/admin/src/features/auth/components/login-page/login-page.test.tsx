import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LocationProbe } from '~/testing/location-probe';
import { apiUrl, problem, signedInAs, staffUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { LoginPage } from './login-page';

function renderLogin(route = '/login') {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="*" element={<LocationProbe />} />
    </Routes>,
    { route },
  );
}

async function signIn(username: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Tên đăng nhập'), username);
  await user.type(screen.getByLabelText('Mật khẩu'), password);
  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
}

describe('LoginPage', () => {
  it('shows the Vietnamese message for wrong credentials', async () => {
    mswServer.use(http.post(apiUrl('/auth/login'), () => problem(401, 'AUTH_INVALID_CREDENTIALS')));
    renderLogin();
    await signIn('lan', 'wrong');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tên đăng nhập hoặc mật khẩu không đúng.',
    );
  });

  it('sends the username as typed on a phone, trimmed and lowercased', async () => {
    let sent: unknown;
    mswServer.use(
      http.post(apiUrl('/auth/login'), async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(staffUser);
      }),
    );
    renderLogin();
    await signIn(' Lan ', 'staff-password-1');
    await screen.findByTestId('location');
    expect(sent).toEqual({ username: 'lan', password: 'staff-password-1' });
  });

  it('goes to ?next after signing in', async () => {
    mswServer.use(http.post(apiUrl('/auth/login'), () => HttpResponse.json(staffUser)));
    renderLogin('/login?next=%2Fusers%3Ftab%3D1');
    await signIn('lan', 'staff-password-1');
    expect(await screen.findByTestId('location')).toHaveTextContent('/users?tab=1');
  });

  it('ignores a ?next that leaves the site', async () => {
    mswServer.use(http.post(apiUrl('/auth/login'), () => HttpResponse.json(staffUser)));
    renderLogin('/login?next=%2F%2Fevil.example');
    await signIn('lan', 'staff-password-1');
    expect(await screen.findByTestId('location')).toHaveTextContent(/^\/$/);
  });

  it('tells the user to wait when rate limited', async () => {
    mswServer.use(http.post(apiUrl('/auth/login'), () => problem(429, 'RATE_LIMITED')));
    renderLogin();
    await signIn('lan', 'wrong');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Bạn thử quá nhiều lần. Hãy đợi một phút rồi thử lại.',
    );
  });

  it('sends someone already signed in straight to ?next', async () => {
    mswServer.use(signedInAs(staffUser));
    renderLogin('/login?next=%2Fusers');
    expect(await screen.findByTestId('location')).toHaveTextContent('/users');
  });
});
