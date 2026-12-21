import { screen, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import {
  apiUrl,
  ownerUser,
  problem,
  shopSettingsFixture,
  signedInAs,
  staffUser,
  writerUser,
} from '~/testing/msw/handlers';
import { articleFixture, translationFixture } from '~/testing/article-fixtures';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { AppRoutes } from './app-routes';

describe('AppRoutes', () => {
  it('greets the signed-in user on the home page', async () => {
    mswServer.use(signedInAs(ownerUser));
    renderWithProviders(<AppRoutes />, { route: '/' });
    expect(await screen.findByRole('heading', { name: 'Hôm nay' })).toBeInTheDocument();
    expect(screen.getByText(/Chào Chủ tiệm/)).toBeInTheDocument();
  });

  it('lists accounts for the owner', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/users'), () =>
        HttpResponse.json({
          data: [
            {
              id: 'u-owner',
              username: 'chu',
              displayName: 'Chủ tiệm',
              role: 'OWNER',
              isActive: true,
              lastLoginAt: '2026-12-12T01:30:00.000Z',
              createdAt: '2026-12-01T00:00:00.000Z',
            },
            {
              id: 'u2',
              username: 'khoa',
              displayName: 'Khoa',
              role: 'STAFF',
              isActive: false,
              lastLoginAt: null,
              createdAt: '2026-12-02T00:00:00.000Z',
            },
          ],
        }),
      ),
    );
    renderWithProviders(<AppRoutes />, { route: '/users' });
    expect(await screen.findByText('@khoa')).toBeInTheDocument();
    expect(screen.getByText('Đã khóa')).toBeInTheDocument();
    expect(screen.getByText('Chưa đăng nhập')).toBeInTheDocument();
    // 01:30 UTC is 08:30 in Da Nang.
    expect(screen.getByText(/08:30/)).toBeInTheDocument();
  });

  it('sends the user to sign in again when the session ends mid-use', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/users'), () => problem(401, 'AUTH_REQUIRED')),
      http.post(apiUrl('/auth/refresh'), () => problem(401, 'AUTH_REFRESH_INVALID')),
    );
    renderWithProviders(<AppRoutes />, { route: '/users' });
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(screen.getByText(translateVi('auth.sessionExpired'))).toBeInTheDocument();
  });

  it('shows settings to the owner, in the navigation too', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/settings'), () => HttpResponse.json(shopSettingsFixture)),
    );
    renderWithProviders(<AppRoutes />, { route: '/settings' });
    expect(
      await screen.findByRole('heading', { name: translateVi('settings.title') }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: translateVi('nav.settings') })).toHaveAttribute(
      'href',
      '/settings',
    );
  });

  it('keeps staff out of settings', async () => {
    mswServer.use(signedInAs(staffUser));
    renderWithProviders(<AppRoutes />, { route: '/settings/fees' });
    expect(
      await screen.findByRole('heading', { name: translateVi('forbidden.title') }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: translateVi('nav.settings') })).toBeNull();
  });

  it('keeps staff out of the contract books, and lets them close their drawer', async () => {
    mswServer.use(signedInAs(staffUser));
    const view = renderWithProviders(<AppRoutes />, { route: '/settings/books' });
    expect(
      await screen.findByRole('heading', { name: translateVi('forbidden.title') }),
    ).toBeInTheDocument();
    view.unmount();
    renderWithProviders(<AppRoutes />, { route: '/cash' });
    expect(
      await screen.findByRole('heading', { name: translateVi('cash.title') }),
    ).toBeInTheDocument();
  });

  it('keeps staff out of revenue, in the navigation too', async () => {
    mswServer.use(signedInAs(staffUser));
    renderWithProviders(<AppRoutes />, { route: '/revenue' });
    expect(
      await screen.findByRole('heading', { name: translateVi('forbidden.title') }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: translateVi('nav.revenue') })).toBeNull();
  });

  it('a writer sees only the content: the navigation, the forbidden page, and the home redirect', async () => {
    mswServer.use(
      signedInAs(writerUser),
      http.get(apiUrl('/articles'), () => HttpResponse.json({ data: [] })),
      http.get(apiUrl('/articles/a1'), () =>
        HttpResponse.json(articleFixture([translationFixture('vi')])),
      ),
    );
    const forbidden = renderWithProviders(<AppRoutes />, { route: '/contracts' });
    expect(
      await screen.findByRole('heading', { name: translateVi('forbidden.title') }),
    ).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: translateVi('nav.label') });
    expect(within(nav).getAllByRole('link')).toHaveLength(1);
    expect(within(nav).getByRole('link', { name: translateVi('nav.content') })).toHaveAttribute(
      'href',
      '/content',
    );
    forbidden.unmount();

    const home = renderWithProviders(<AppRoutes />, { route: '/' });
    expect(
      await screen.findByRole('heading', { name: translateVi('content.title') }),
    ).toBeInTheDocument();
    home.unmount();

    const screens = [
      ['/content', 'content.title'],
      ['/content/new', 'content.createTitle'],
      ['/content/a1', 'content.editTitle'],
    ] as const;
    for (const [route, heading] of screens) {
      const view = renderWithProviders(<AppRoutes />, { route });
      expect(
        await screen.findByRole('heading', { name: translateVi(heading) }),
      ).toBeInTheDocument();
      view.unmount();
    }
  });

  it('keeps every operations screen closed to a writer', async () => {
    mswServer.use(signedInAs(writerUser));
    for (const route of [
      '/calendar',
      '/holds',
      '/customers',
      '/fleet',
      '/cash',
      '/users',
      '/audit',
    ]) {
      const view = renderWithProviders(<AppRoutes />, { route });
      expect(
        await screen.findByRole('heading', { name: translateVi('forbidden.title') }),
      ).toBeInTheDocument();
      view.unmount();
    }
  });

  it('keeps staff out of the content', async () => {
    mswServer.use(signedInAs(staffUser));
    renderWithProviders(<AppRoutes />, { route: '/content' });
    expect(
      await screen.findByRole('heading', { name: translateVi('forbidden.title') }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: translateVi('nav.content') })).toBeNull();
  });
});
