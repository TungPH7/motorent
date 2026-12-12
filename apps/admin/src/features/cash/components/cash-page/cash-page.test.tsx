import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import type { CashClosing, CashPeriod } from '@motorent/contracts/cash';
import { apiUrl, ownerUser, problem, signedInAs, staffUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { CashPage } from './cash-page';

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`cash.${key}`, values);
const lan = { id: 'u-staff', displayName: 'Lan' };
const contract = { id: 'contract-1', paperNumber: 'A-0123' };
const PERIOD: CashPeriod = {
  user: lan,
  from: null,
  until: '2026-12-13T12:00:00.000Z',
  figures: {
    cashPaymentsVnd: 450_000,
    depositsReceivedVnd: 2_000_000,
    depositsRefundedVnd: 0,
    expectedVnd: 2_450_000,
    foreignCash: [{ currency: 'USD', amount: '20.00', countedAsVnd: 500_000 }],
  },
  payments: [
    {
      id: 'p1',
      receivedAt: '2026-12-13T03:00:00.000Z',
      category: 'RENT',
      amountVnd: 450_000,
      foreignCurrency: null,
      foreignAmount: null,
      contract,
    },
  ],
  deposits: [
    { id: 'd1', at: '2026-12-13T03:00:00.000Z', kind: 'RECEIVED', amountVnd: 2_000_000, contract },
  ],
};
const CLOSING: CashClosing = {
  id: 'closing-1',
  user: lan,
  from: null,
  until: '2026-12-13T12:00:00.000Z',
  figures: PERIOD.figures,
  countedVnd: 2_440_000,
  differenceVnd: -10_000,
  note: 'Thiếu 10k',
  submittedAt: '2026-12-13T12:00:00.000Z',
  confirmedBy: null,
  confirmedAt: null,
};

function serve(closings: CashClosing[] = []) {
  const reads = { current: 0 };
  mswServer.use(
    http.get(apiUrl('/cash-closings/current'), () => {
      reads.current += 1;
      return HttpResponse.json(PERIOD);
    }),
    http.get(apiUrl('/cash-closings/deposits-held'), () =>
      HttpResponse.json({ cashVnd: 2_000_000, transferVnd: 1_000_000 }),
    ),
    http.get(apiUrl('/cash-closings'), () => HttpResponse.json({ data: closings })),
  );
  return reads;
}

describe('CashPage', () => {
  it('shows what the drawer should hold, foreign cash apart', async () => {
    mswServer.use(signedInAs(staffUser));
    serve();
    renderWithProviders(<CashPage />);
    const drawer = await screen.findByRole('region', { name: label('drawer') });
    expect(within(drawer).getByText(/2\.450\.000 đ/)).toBeInTheDocument();
    expect(within(drawer).getByText(/20,00 USD/)).toBeInTheDocument();
    expect(within(drawer).getByText(/500\.000 đ/)).toBeInTheDocument();
  });

  it('asks for a note when the count differs, then closes once', async () => {
    mswServer.use(signedInAs(staffUser));
    serve();
    const sent: unknown[] = [];
    mswServer.use(
      http.post(apiUrl('/cash-closings'), async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json(CLOSING, { status: 201 });
      }),
    );
    renderWithProviders(<CashPage />);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(label('counted')), '2440000');
    await user.click(screen.getByRole('button', { name: label('close') }));
    expect(await screen.findByText(translateVi('errors.CASH_NOTE_REQUIRED'))).toBeInTheDocument();
    expect(sent).toHaveLength(0);
    await user.type(screen.getByLabelText(label('note')), 'Thiếu 10k');
    await user.click(screen.getByRole('button', { name: label('close') }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({
      expectedVnd: 2_450_000,
      countedVnd: 2_440_000,
      note: 'Thiếu 10k',
      requestId: expect.stringMatching(/^[0-9a-f-]{36}$/) as unknown,
    });
    expect(await screen.findByText(label('closed'))).toBeInTheDocument();
  });

  it('reloads the figures when they moved', async () => {
    mswServer.use(signedInAs(staffUser));
    const reads = serve();
    mswServer.use(http.post(apiUrl('/cash-closings'), () => problem(409, 'CASH_CHANGED')));
    renderWithProviders(<CashPage />);
    const user = userEvent.setup();
    const counted = await screen.findByLabelText(label('counted'));
    await user.type(counted, '2450000');
    await user.click(screen.getByRole('button', { name: label('close') }));
    expect(await screen.findByText(translateVi('errors.CASH_CHANGED'))).toBeInTheDocument();
    await waitFor(() => expect(reads.current).toBeGreaterThan(1));
    expect(screen.getByLabelText(label('counted'))).toHaveValue('2.450.000');
  });

  it('lets the owner confirm a closing, staff not', async () => {
    mswServer.use(signedInAs(ownerUser));
    serve([CLOSING]);
    const confirmed: string[] = [];
    mswServer.use(
      http.post(apiUrl('/cash-closings/:id/confirm'), ({ params }) => {
        confirmed.push(String(params.id));
        return HttpResponse.json({
          ...CLOSING,
          confirmedBy: lan,
          confirmedAt: CLOSING.submittedAt,
        });
      }),
    );
    const view = renderWithProviders(<CashPage />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('confirm') }));
    await waitFor(() => expect(confirmed).toEqual(['closing-1']));
    view.unmount();
    mswServer.use(signedInAs(staffUser));
    serve([CLOSING]);
    renderWithProviders(<CashPage />);
    await screen.findByText(/Thiếu 10k/);
    expect(screen.queryByRole('button', { name: label('confirm') })).toBeNull();
  });
});
