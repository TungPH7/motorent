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
  receivedFromOwnerVnd: 0,
  countedVnd: 2_440_000,
  differenceVnd: -10_000,
  note: 'Thiếu 10k',
  closedBy: lan,
  submittedAt: '2026-12-13T12:00:00.000Z',
  confirmedBy: null,
  confirmedAt: null,
};

const account = (user: { id: string; displayName: string }, role: 'OWNER' | 'STAFF') => ({
  ...user,
  username: user.id,
  role,
  isActive: true,
  lastLoginAt: null,
  createdAt: '2026-12-01T00:00:00.000Z',
});

function serve(closings: CashClosing[] = [], period: CashPeriod = PERIOD) {
  const reads = { current: 0, userIds: [] as (string | null)[] };
  mswServer.use(
    http.get(apiUrl('/cash-closings/current'), ({ request }) => {
      reads.current += 1;
      reads.userIds.push(new URL(request.url).searchParams.get('userId'));
      return HttpResponse.json(period);
    }),
    http.get(apiUrl('/users'), () =>
      HttpResponse.json({
        data: [account(ownerUser, 'OWNER'), account(lan, 'STAFF')],
      }),
    ),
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

  it('turns the close button off when there is no cash to close', async () => {
    mswServer.use(signedInAs(staffUser));
    serve([], {
      ...PERIOD,
      figures: {
        cashPaymentsVnd: 0,
        depositsReceivedVnd: 0,
        depositsRefundedVnd: 0,
        expectedVnd: 0,
        foreignCash: [],
      },
      payments: [],
      deposits: [],
    });
    renderWithProviders(<CashPage />);
    expect(await screen.findByText(label('nothingToClose'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: label('close') })).toBeDisabled();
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

  it('counts the cash the owner handed over for refunds', async () => {
    mswServer.use(signedInAs(staffUser));
    serve([], {
      ...PERIOD,
      figures: {
        cashPaymentsVnd: 0,
        depositsReceivedVnd: 0,
        depositsRefundedVnd: 2_000_000,
        expectedVnd: -2_000_000,
        foreignCash: [],
      },
    });
    const sent: unknown[] = [];
    mswServer.use(
      http.post(apiUrl('/cash-closings'), async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json(CLOSING, { status: 201 });
      }),
    );
    renderWithProviders(<CashPage />);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(label('fromOwner')), '2000000');
    await user.type(screen.getByLabelText(label('counted')), '0');
    await user.click(screen.getByRole('button', { name: label('close') }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({
      expectedVnd: -2_000_000,
      receivedFromOwnerVnd: 2_000_000,
      countedVnd: 0,
      note: '',
    });
  });

  it("lets the owner count someone else's drawer", async () => {
    mswServer.use(signedInAs(ownerUser));
    const reads = serve();
    const sent: unknown[] = [];
    mswServer.use(
      http.post(apiUrl('/cash-closings'), async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json(CLOSING, { status: 201 });
      }),
    );
    renderWithProviders(<CashPage />);
    const user = userEvent.setup();
    await screen.findByRole('option', { name: 'Lan' });
    await user.selectOptions(screen.getByLabelText(label('whose')), 'u-staff');
    await waitFor(() => expect(reads.userIds).toContain('u-staff'));
    await user.type(await screen.findByLabelText(label('counted')), '2450000');
    await user.click(screen.getByRole('button', { name: label('close') }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ userId: 'u-staff', countedVnd: 2_450_000 });
  });

  it('shows on each closing what the drawer should have held, foreign cash too', async () => {
    mswServer.use(signedInAs(ownerUser));
    serve([{ ...CLOSING, receivedFromOwnerVnd: 100_000, closedBy: ownerUser }]);
    renderWithProviders(<CashPage />);
    const row = (await screen.findByText(/Thiếu 10k/)).closest('li');
    if (row === null) throw new Error('no closing row');
    expect(
      within(row).getByText(
        label('heldLine', { held: '2.550.000 đ', expected: '2.450.000 đ', fromOwner: '100.000 đ' }),
      ),
    ).toBeInTheDocument();
    expect(
      within(row).getByText(
        label('foreign', { amount: '20,00', currency: 'USD', vnd: '500.000 đ' }),
      ),
    ).toBeInTheDocument();
    expect(
      within(row).getByText(label('closedBy', { name: ownerUser.displayName })),
    ).toBeInTheDocument();
  });
});
