import type { ApiToken } from '@motorent/contracts/api-tokens';
import type { UserSummary } from '@motorent/contracts/users';
import { createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiUrl, problem } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { UserFormPage } from '../user-form-page';

const SECRET = 'mrw_secret-shown-once-0123456789';

function account(role: UserSummary['role']): UserSummary {
  return {
    id: 'u-w',
    username: 'mai',
    displayName: 'Mai',
    role,
    isActive: true,
    lastLoginAt: null,
    createdAt: '2026-12-12T01:00:00.000Z',
  };
}

function token(overrides: Partial<ApiToken>): ApiToken {
  return {
    id: 't1',
    name: 'Máy của Tùng',
    prefix: 'mrw_ab12',
    createdAt: '2026-12-20T01:00:00.000Z',
    lastUsedAt: null,
    revokedAt: null,
    createdByName: 'Chủ tiệm',
    ...overrides,
  };
}

function serve(role: UserSummary['role'], tokens: ApiToken[]) {
  mswServer.use(
    http.get(apiUrl('/users'), () => HttpResponse.json({ data: [account(role)] })),
    http.get(apiUrl('/users/u-w/tokens'), () => HttpResponse.json({ data: tokens })),
  );
}

function renderEdit() {
  return renderWithProviders(
    <Routes>
      <Route path="/users/:id" element={<UserFormPage />} />
    </Routes>,
    { route: '/users/u-w' },
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('ApiTokensCard', () => {
  it("lists a writer's tokens", async () => {
    serve('WRITER', [
      token({ id: 't1', lastUsedAt: '2026-12-22T03:30:00.000Z' }),
      token({ id: 't2', name: 'Máy cũ', revokedAt: '2026-12-21T01:00:00.000Z' }),
    ]);
    renderEdit();
    expect(await screen.findByText('Máy của Tùng')).toBeInTheDocument();
    expect(screen.getByText('Máy cũ')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Thu hồi/ })).toHaveLength(1);
    expect(screen.getAllByText('Đã thu hồi')).toHaveLength(1);
    expect(screen.getAllByText('mrw_ab12…')).toHaveLength(2);
    expect(screen.getAllByText(/Chưa dùng/)).toHaveLength(1);
    // 03:30 UTC is 10:30 on the shop's clock.
    expect(screen.getByText(/^Dùng lần cuối 10:30 22\/12\/26$/)).toBeInTheDocument();
  });

  it('shows a new token once', async () => {
    serve('WRITER', []);
    let sent: unknown;
    mswServer.use(
      http.post(apiUrl('/users/u-w/tokens'), async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(
          { ...token({ id: 't9', name: 'Agent mới' }), token: SECRET },
          { status: 201 },
        );
      }),
    );
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    renderEdit();
    await user.click(await screen.findByRole('button', { name: 'Tạo token' }));
    await user.type(screen.getByLabelText('Tên'), 'Agent mới');
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Tạo token' }));
    expect(await screen.findByText(SECRET)).toBeInTheDocument();
    expect(sent).toEqual({ name: 'Agent mới' });
    expect(screen.getByText(/Token chỉ hiện một lần/)).toBeInTheDocument();
    // Escape fires `cancel` on the dialog: once the secret is shown it must not close.
    const shown = screen.getByRole('dialog');
    expect(fireEvent(shown, createEvent('cancel', shown, { cancelable: true }))).toBe(false);
    expect(screen.getByText(SECRET)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Chép' }));
    expect(writeText).toHaveBeenCalledWith(SECRET);
    await user.click(screen.getByRole('button', { name: 'Đóng' }));
    await waitFor(() => expect(screen.queryByText(SECRET)).toBeNull());
    await user.click(screen.getByRole('button', { name: 'Tạo token' }));
    expect(screen.queryByText(SECRET)).toBeNull();
    expect(screen.getByLabelText('Tên')).toHaveValue('');
  });

  it('shows the translated message when the limit is reached', async () => {
    serve('WRITER', []);
    mswServer.use(http.post(apiUrl('/users/u-w/tokens'), () => problem(409, 'API_TOKEN_LIMIT')));
    const user = userEvent.setup();
    renderEdit();
    await user.click(await screen.findByRole('button', { name: 'Tạo token' }));
    await user.type(screen.getByLabelText('Tên'), 'Thêm');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Tạo token' }));
    expect(await screen.findByText(translateVi('errors.API_TOKEN_LIMIT'))).toBeInTheDocument();
  });

  it('revokes after asking', async () => {
    serve('WRITER', [token({ id: 't1' })]);
    let revoked = false;
    let revokeRequest: { method: string; path: string } | undefined;
    mswServer.use(
      http.get(apiUrl('/users/u-w/tokens'), () =>
        HttpResponse.json({
          data: [token({ id: 't1', revokedAt: revoked ? '2026-12-22T01:00:00.000Z' : null })],
        }),
      ),
      http.post(apiUrl('/users/u-w/tokens/t1/revoke'), ({ request }) => {
        revokeRequest = { method: request.method, path: new URL(request.url).pathname };
        revoked = true;
        return HttpResponse.json(token({ id: 't1', revokedAt: '2026-12-22T01:00:00.000Z' }));
      }),
    );
    const user = userEvent.setup();
    renderEdit();
    await user.click(await screen.findByRole('button', { name: /^Thu hồi/ }));
    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByText(
        'Thu hồi token Máy của Tùng? Agent dùng token này sẽ bị từ chối ngay.',
      ),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Thu hồi' }));
    expect(await screen.findByText('Đã thu hồi')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Thu hồi/ })).toBeNull();
    expect(revokeRequest).toEqual({
      method: 'POST',
      path: new URL(apiUrl('/users/u-w/tokens/t1/revoke')).pathname,
    });
  });

  it('refreshes the tokens after a password reset', async () => {
    let reset = false;
    mswServer.use(
      http.get(apiUrl('/users'), () => HttpResponse.json({ data: [account('WRITER')] })),
      http.get(apiUrl('/users/u-w/tokens'), () =>
        HttpResponse.json({
          data: [token({ id: 't1', revokedAt: reset ? '2026-12-22T01:00:00.000Z' : null })],
        }),
      ),
      http.post(apiUrl('/users/u-w/password'), () => {
        reset = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    renderEdit();
    expect(await screen.findByRole('button', { name: /^Thu hồi/ })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Mật khẩu mới'), 'mat-khau-moi-1234');
    await user.click(screen.getByRole('button', { name: 'Đặt lại mật khẩu' }));
    expect(await screen.findByText('Đã thu hồi')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Thu hồi/ })).toBeNull();
  });

  it('has no card for staff', async () => {
    serve('STAFF', []);
    renderEdit();
    expect(await screen.findByText('Mai · @mai')).toBeInTheDocument();
    expect(screen.queryByText('Token cho agent viết bài')).toBeNull();
  });
});
