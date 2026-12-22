import type { SessionUser } from '@motorent/contracts/auth';
import { screen, within } from '@testing-library/react';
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

  it('keeps four screens in the phone bar and the rest under "Thêm"', async () => {
    renderWithProviders(
      <AppShell user={user('STAFF')} onLogout={vi.fn()}>
        x
      </AppShell>,
    );
    const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' });
    const bar = within(nav)
      .getAllByRole('listitem')
      .filter((item) => item.dataset.phone === 'bar');
    expect(bar.map((item) => item.textContent)).toEqual(['Hôm nay', 'Lịch xe', 'Đơn giữ', 'Khách']);

    const more = within(nav).getByRole('button', { name: 'Thêm' });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(more);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    const menu = screen.getByRole('list', { name: 'Các mục khác' });
    expect(within(menu).getByRole('link', { name: 'Xe' })).toBeInTheDocument();
    expect(within(menu).queryByRole('link', { name: 'Cài đặt' })).toBeNull();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('list', { name: 'Các mục khác' })).toBeNull();
    expect(more).toHaveFocus();
  });

  it('closes the "Thêm" list when a screen is picked or the page is tapped elsewhere', async () => {
    renderWithProviders(
      <AppShell user={user('OWNER')} onLogout={vi.fn()}>
        <p>Phần chính</p>
      </AppShell>,
    );
    const more = screen.getByRole('button', { name: 'Thêm' });
    await userEvent.click(more);
    const menu = screen.getByRole('list', { name: 'Các mục khác' });
    expect(
      within(menu)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'Hợp đồng',
      'Xe',
      'Tiền cuối ngày',
      'Tra phạt nguội',
      'Nội dung',
      'Doanh thu',
      'Nhật ký',
      'Người dùng',
      'Cài đặt',
    ]);
    await userEvent.click(within(menu).getByRole('link', { name: 'Cài đặt' }));
    expect(screen.queryByRole('list', { name: 'Các mục khác' })).toBeNull();

    await userEvent.click(more);
    await userEvent.click(screen.getByText('Phần chính'));
    expect(screen.queryByRole('list', { name: 'Các mục khác' })).toBeNull();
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

  it('gives a writer one item, in the phone bar, with nothing under "Thêm"', () => {
    renderWithProviders(
      <AppShell user={user('WRITER')} onLogout={vi.fn()}>
        x
      </AppShell>,
    );
    const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' });
    const items = within(nav).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['Nội dung']);
    expect(items[0]?.dataset.phone).toBe('bar');
    expect(within(nav).queryByRole('button', { name: 'Thêm' })).toBeNull();
  });

  it('leaves the phone bar of the owner as it was', () => {
    renderWithProviders(
      <AppShell user={user('OWNER')} onLogout={vi.fn()}>
        x
      </AppShell>,
    );
    const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' });
    const bar = within(nav)
      .getAllByRole('listitem')
      .filter((item) => item.dataset.phone === 'bar');
    expect(bar.map((item) => item.textContent)).toEqual(['Hôm nay', 'Lịch xe', 'Đơn giữ', 'Khách']);
  });
});
