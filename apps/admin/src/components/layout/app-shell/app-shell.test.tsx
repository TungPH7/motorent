import type { SessionUser } from '@motorent/contracts/auth';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '~/testing/render-with-providers';
import { AppShell } from './app-shell';

const user = (role: SessionUser['role']): SessionUser => ({
  id: '1',
  username: 'lan',
  displayName: 'Lan',
  role,
});

describe('AppShell', () => {
  it('hides "Người dùng" from staff and shows it to the owner', () => {
    const { unmount } = renderWithProviders(
      <AppShell user={user('STAFF')} onLogout={vi.fn()}>
        x
      </AppShell>,
    );
    expect(screen.getByRole('link', { name: 'Hôm nay' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Người dùng' })).toBeNull();
    unmount();
    renderWithProviders(
      <AppShell user={user('OWNER')} onLogout={vi.fn()}>
        x
      </AppShell>,
    );
    expect(screen.getByRole('link', { name: 'Người dùng' })).toBeInTheDocument();
  });

  it('shows who is signed in and signs out on request', async () => {
    const onLogout = vi.fn();
    renderWithProviders(
      <AppShell user={user('STAFF')} onLogout={onLogout}>
        <p>Nội dung</p>
      </AppShell>,
    );
    expect(screen.getByText('Lan')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent('Nội dung');
    await userEvent.click(screen.getByRole('button', { name: 'Đăng xuất' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it('marks the current page in the navigation', () => {
    renderWithProviders(
      <AppShell user={user('OWNER')} onLogout={vi.fn()}>
        x
      </AppShell>,
      { route: '/users' },
    );
    expect(screen.getByRole('link', { name: 'Người dùng' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Hôm nay' })).not.toHaveAttribute('aria-current');
  });
});
