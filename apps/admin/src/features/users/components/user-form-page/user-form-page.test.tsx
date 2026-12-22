import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LocationProbe } from '~/testing/location-probe';
import { apiUrl, problem } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { UserFormPage } from './user-form-page';

function renderNewUser() {
  return renderWithProviders(
    <Routes>
      <Route path="/users/new" element={<UserFormPage />} />
      <Route path="/users" element={<LocationProbe />} />
    </Routes>,
    { route: '/users/new' },
  );
}

async function fill(password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Tên đăng nhập'), 'minh');
  await user.type(screen.getByLabelText('Tên hiển thị'), 'Minh');
  await user.type(screen.getByLabelText('Mật khẩu'), password);
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
}

describe('UserFormPage (new)', () => {
  it('puts the server "username taken" error under the username field', async () => {
    mswServer.use(
      http.post(apiUrl('/users'), () =>
        problem(409, 'CONFLICT_USERNAME_TAKEN', {
          errors: [{ field: 'username', message: 'CONFLICT_USERNAME_TAKEN' }],
        }),
      ),
    );
    renderNewUser();
    await fill('minh-password-1');
    expect(await screen.findByText('Tên đăng nhập này đã có người dùng.')).toBeInTheDocument();
    expect(screen.getByLabelText('Tên đăng nhập')).toHaveAttribute('aria-invalid', 'true');
  });

  it('blocks a 11-character password before calling the api', async () => {
    let calls = 0;
    mswServer.use(
      http.post(apiUrl('/users'), () => {
        calls += 1;
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    renderNewUser();
    await fill('a'.repeat(11));
    expect(await screen.findByText('Cần ít nhất 12 ký tự.')).toBeInTheDocument();
    expect(calls).toBe(0);
  });

  it('creates the account, says so, and goes back to the list', async () => {
    let sent: unknown;
    mswServer.use(
      http.post(apiUrl('/users'), async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(
          {
            id: 'u9',
            username: 'minh',
            displayName: 'Minh',
            role: 'STAFF',
            isActive: true,
            lastLoginAt: null,
            createdAt: '2026-12-12T01:00:00.000Z',
          },
          { status: 201 },
        );
      }),
    );
    renderNewUser();
    await fill('minh-password-1');
    expect(await screen.findByTestId('location')).toHaveTextContent('/users');
    expect(sent).toEqual({
      username: 'minh',
      displayName: 'Minh',
      password: 'minh-password-1',
      role: 'STAFF',
    });
    expect(screen.getByRole('status')).toHaveTextContent('Đã thêm Minh.');
  });

  it('lets the owner create a writer', async () => {
    let sent: unknown;
    mswServer.use(
      http.post(apiUrl('/users'), async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(
          {
            id: 'u10',
            username: 'minh',
            displayName: 'Minh',
            role: 'WRITER',
            isActive: true,
            lastLoginAt: null,
            createdAt: '2026-12-12T01:00:00.000Z',
          },
          { status: 201 },
        );
      }),
    );
    renderNewUser();
    await userEvent.selectOptions(screen.getByLabelText('Vai trò'), 'Người viết');
    await fill('minh-password-1');
    expect(await screen.findByTestId('location')).toHaveTextContent('/users');
    expect(sent).toEqual({
      username: 'minh',
      displayName: 'Minh',
      password: 'minh-password-1',
      role: 'WRITER',
    });
  });
});
