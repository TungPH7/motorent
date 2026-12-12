import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RevenueResponse } from '@motorent/contracts/revenue';
import { downloadCsv } from '~/lib/csv/download-csv';
import { apiUrl, ownerUser, signedInAs } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { RevenuePage } from './revenue-page';

vi.mock('~/lib/csv/download-csv', () => ({ downloadCsv: vi.fn() }));

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`revenue.${key}`, values);
const zeroCategories = { RENT: 0, DELIVERY: 0, LATE_FEE: 0, PICKUP: 0, DAMAGE: 0 };
const bucket = (period: string, totalVnd: number) => ({
  period,
  totalVnd,
  byCategory: { ...zeroCategories, RENT: totalVnd },
  byMethod: { CASH: totalVnd, TRANSFER: 0, DEPOSIT: 0 },
});
const DECEMBER: RevenueResponse = {
  granularity: 'DAY',
  period: '2026-12',
  totalVnd: 350_000,
  deposits: { receivedVnd: 2_000_000, deductedVnd: 0, refundedVnd: 0 },
  buckets: [bucket('2026-12-01', 450_000), bucket('2026-12-02', -100_000)],
  byVehicle: [{ vehicle: { id: 'vehicle-1', plate: '43B1-123.45' }, totalVnd: 350_000 }],
  byStaff: [{ user: { id: 'u-staff', displayName: 'Lan' }, totalVnd: 350_000 }],
};
const lan = { id: 'u-staff', displayName: 'Lan' };

function serve() {
  const asked: URL[] = [];
  mswServer.use(
    signedInAs(ownerUser),
    http.get(apiUrl('/revenue'), ({ request }) => {
      const url = new URL(request.url);
      asked.push(url);
      const granularity = url.searchParams.get('granularity');
      return HttpResponse.json(
        granularity === 'YEAR'
          ? { ...DECEMBER, granularity: 'YEAR', period: null, buckets: [bucket('2026', 350_000)] }
          : DECEMBER,
      );
    }),
    http.get(apiUrl('/revenue/payments'), ({ request }) => {
      asked.push(new URL(request.url));
      return HttpResponse.json({
        data: [
          {
            id: 'p1',
            receivedAt: '2026-12-01T03:00:00.000Z',
            category: 'RENT',
            method: 'CASH',
            amountVnd: 450_000,
            foreignCurrency: null,
            foreignAmount: null,
            note: '',
            receivedBy: lan,
            contract: { id: 'contract-1', paperNumber: 'A-0123' },
            customer: { id: 'customer-1', fullName: 'Jane, "JJ" Smith' },
            vehicle: { id: 'vehicle-1', plate: '43B1-123.45' },
          },
        ],
      });
    }),
    http.get(apiUrl('/revenue/adjustments'), ({ request }) => {
      asked.push(new URL(request.url));
      return HttpResponse.json({ data: [] });
    }),
    http.get(apiUrl('/users'), () =>
      HttpResponse.json({
        data: [
          {
            ...lan,
            username: 'lan',
            role: 'STAFF',
            isActive: true,
            lastLoginAt: null,
            createdAt: '2026-12-01T00:00:00.000Z',
          },
        ],
      }),
    ),
  );
  return asked;
}

describe('RevenuePage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-13T03:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.mocked(downloadCsv).mockReset();
  });

  it('shows the days of a month with their totals, negative ones as negative', async () => {
    const asked = serve();
    renderWithProviders(<RevenuePage />, { route: '/revenue' });
    const table = await screen.findByRole('table', { name: label('byPeriod') });
    // The day's total and its cash column both read −100.000 đ.
    expect(within(table).getAllByText(/-100\.000 đ|−100\.000 đ/)).toHaveLength(2);
    expect(asked[0]?.searchParams.get('period')).toBe('2026-12');
  });

  it("exports the month's payments to CSV", async () => {
    serve();
    renderWithProviders(<RevenuePage />, { route: '/revenue' });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('exportPayments') }));
    await waitFor(() => expect(downloadCsv).toHaveBeenCalledTimes(1));
    const [fileName, csv] = vi.mocked(downloadCsv).mock.calls[0] ?? ['', ''];
    expect(fileName).toBe(label('csv.paymentsFile', { period: '2026-12' }));
    const [header, row] = csv.split('\r\n');
    expect(header).toContain(label('csv.paperNumber'));
    expect(row).toContain('"Jane, ""JJ"" Smith"');
    expect(row).toContain('450000');
    expect(row).toContain('2026-12-01 10:00');
  });

  it('filters discounts, surcharges and give-backs by staff', async () => {
    const asked = serve();
    renderWithProviders(<RevenuePage />, { route: '/revenue' });
    const user = userEvent.setup();
    await screen.findByRole('option', { name: 'Lan' });
    await user.selectOptions(screen.getByLabelText(label('adjustmentsStaff')), 'u-staff');
    await waitFor(() =>
      expect(
        asked.some(
          (url) =>
            url.pathname.endsWith('/revenue/adjustments') &&
            url.searchParams.get('userId') === 'u-staff',
        ),
      ).toBe(true),
    );
  });

  it('hides the export of a whole-years view', async () => {
    serve();
    renderWithProviders(<RevenuePage />, { route: '/revenue?granularity=YEAR' });
    await screen.findByRole('table', { name: label('byPeriod') });
    expect(screen.queryByRole('button', { name: label('exportPayments') })).toBeNull();
  });
});
