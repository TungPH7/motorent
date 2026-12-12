import { screen, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TodayResponse } from '@motorent/contracts/today';
import {
  apiUrl,
  contractFixture,
  holdFixture,
  ownerUser,
  signedInAs,
  staffUser,
} from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { HomePage } from './home-page';

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`home.${key}`, values);
/** 10:00 in Da Nang on 13 December 2026. */
const NOW = new Date('2026-12-13T03:00:00.000Z');

function serve(today: Partial<TodayResponse>) {
  mswServer.use(
    http.get(apiUrl('/today'), () =>
      HttpResponse.json({ date: '2026-12-13', pickups: [], returns: [], rentals: null, ...today }),
    ),
    http.get(apiUrl('/alerts'), () => HttpResponse.json({ data: [] })),
  );
}

describe('HomePage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('groups pick-ups and returns into late, today and tomorrow', async () => {
    mswServer.use(signedInAs(staffUser));
    serve({
      pickups: [
        holdFixture({ id: 'hold-late', pickupAt: '2026-12-13T02:00:00.000Z' }),
        holdFixture({ id: 'hold-today', pickupAt: '2026-12-13T08:00:00.000Z' }),
      ],
      returns: [
        contractFixture({ id: 'late', returnAt: '2026-12-12T03:00:00.000Z', overdue: true }),
        contractFixture({ id: 'tomorrow', returnAt: '2026-12-14T03:00:00.000Z' }),
      ],
    });
    renderWithProviders(<HomePage displayName="Lan" userRole="STAFF" />);
    const pickups = await screen.findByRole('region', { name: label('pickups') });
    expect(
      within(pickups).getByRole('heading', { name: label('groups.LATE_PICKUP') }),
    ).toBeInTheDocument();
    expect(
      within(pickups).getByRole('heading', { name: label('groups.TODAY') }),
    ).toBeInTheDocument();
    expect(within(pickups).queryByRole('heading', { name: label('groups.TOMORROW') })).toBeNull();
    const returns = screen.getByRole('region', { name: label('returns') });
    expect(
      within(returns).getByRole('heading', { name: label('groups.LATE_RETURN') }),
    ).toBeInTheDocument();
    expect(
      within(returns).getByRole('heading', { name: label('groups.TOMORROW') }),
    ).toBeInTheDocument();
    const [returnLink] = within(returns).getAllByRole('link', { name: label('returnBike') });
    expect(returnLink).toHaveAttribute('href', '/contracts/late/return');
  });

  it('moves a return to late when the page, left open, reloads after its time', async () => {
    mswServer.use(signedInAs(staffUser));
    // Due back at 11:00 in Da Nang.
    serve({ returns: [contractFixture({ id: 'due', returnAt: '2026-12-13T04:00:00.000Z' })] });
    renderWithProviders(<HomePage displayName="Lan" userRole="STAFF" />);
    const returns = await screen.findByRole('region', { name: label('returns') });
    expect(
      within(returns).getByRole('heading', { name: label('groups.TODAY') }),
    ).toBeInTheDocument();
    // 12:00: the counter's screen comes back into view and the lists reload.
    vi.setSystemTime(new Date('2026-12-13T05:00:00.000Z'));
    window.dispatchEvent(new Event('visibilitychange'));
    expect(
      await within(returns).findByRole('heading', { name: label('groups.LATE_RETURN') }),
    ).toBeInTheDocument();
  });

  it('says so when nothing is due', async () => {
    mswServer.use(signedInAs(staffUser));
    serve({});
    renderWithProviders(<HomePage displayName="Lan" userRole="STAFF" />);
    expect(await screen.findByText(label('nothingDue'))).toBeInTheDocument();
  });

  it('shows the owner the rentals with a rider short of the licence, and staff not', async () => {
    mswServer.use(signedInAs(ownerUser));
    serve({ rentals: { active: 3, unlicensed: 1 } });
    const view = renderWithProviders(<HomePage displayName="Chủ" userRole="OWNER" />);
    expect(
      await screen.findByText(label('rentals', { active: 3, unlicensed: 1 })),
    ).toBeInTheDocument();
    view.unmount();
    serve({});
    renderWithProviders(<HomePage displayName="Lan" userRole="STAFF" />);
    await screen.findByText(label('nothingDue'));
    expect(screen.queryByText(/có người lái không đủ bằng/)).toBeNull();
  });
});
