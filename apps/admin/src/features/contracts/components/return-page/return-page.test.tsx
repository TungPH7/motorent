import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { LocationProbe } from '~/testing/location-probe';
import {
  apiUrl,
  bikeModelFixture,
  contractFixture,
  feeItemFixture,
  shopSettingsFixture,
  signedInAs,
  staffUser,
  vehicleFixture,
} from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ReturnPage } from './return-page';

vi.mock('~/lib/photos/compress-photo', () => ({
  compressPhoto: (file: Blob) => Promise.resolve(new Blob([file], { type: 'image/jpeg' })),
}));

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`contracts.return.${key}`, values);
/** Three hours after the fixture's return (24 Dec, 08:00 in Da Nang). */
const THREE_HOURS_LATE = '2026-12-24T11:00';
const ON_TIME = '2026-12-24T08:00';
const HELMET = feeItemFixture({ id: 'fee-helmet', name: 'Mất mũ', amountVnd: 100_000 });

function serve(answers: (() => Response)[] = []) {
  const sent: unknown[] = [];
  mswServer.use(
    signedInAs(staffUser),
    http.get(apiUrl('/contracts/:id'), () => HttpResponse.json(contractFixture())),
    http.get(apiUrl('/fleet'), () =>
      HttpResponse.json({ bikeModels: [bikeModelFixture()], vehicles: [vehicleFixture()] }),
    ),
    http.get(apiUrl('/settings'), () => HttpResponse.json(shopSettingsFixture)),
    http.get(apiUrl('/fee-items'), () =>
      HttpResponse.json({ data: [HELMET, feeItemFixture({ id: 'fee-old', isActive: false })] }),
    ),
    http.get(apiUrl('/photos'), () => HttpResponse.json({ data: [] })),
    http.post(apiUrl('/contracts/:id/return'), async ({ request }) => {
      sent.push(await request.json());
      const answer = answers[sent.length - 1];
      return answer
        ? answer()
        : HttpResponse.json(contractFixture({ status: 'RETURNED' }), { status: 201 });
    }),
  );
  return sent;
}

function renderPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/contracts/:id/return" element={<ReturnPage />} />
      <Route path="*" element={<LocationProbe />} />
    </Routes>,
    { route: '/contracts/contract-1/return' },
  );
}

/** The time back and the odometer, which every return needs. */
async function startReturn(user: ReturnType<typeof userEvent.setup>, at = THREE_HOURS_LATE) {
  fireEvent.change(await screen.findByLabelText(label('returnedAt')), { target: { value: at } });
  await user.type(screen.getByLabelText(label('odometer')), '1400');
}

const save = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: label('submit') }));

describe('ReturnPage', () => {
  it('charges three hours late and a lost helmet from the deposit, and says what the guest gets back', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await startReturn(user);
    expect(screen.getByText(label('listedLate', { amount: 90_000 }))).toBeInTheDocument();
    expect(screen.getByText(label('lateHours', { hours: 3 }))).toBeInTheDocument();
    expect(screen.getByLabelText(label('paperLate'))).toHaveValue('90.000');
    await user.click(screen.getByRole('button', { name: label('addFee') }));
    await user.selectOptions(screen.getByLabelText(label('feeItem')), 'fee-helmet');
    expect(await screen.findByText(label('deducted', { amount: 190_000 }))).toBeInTheDocument();
    expect(screen.getByText(label('depositRefund', { amount: 1_810_000 }))).toBeInTheDocument();
    await save(user);
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({
      returnedAt: '2026-12-24T04:00:00.000Z',
      odometerKm: 1_400,
      paperLateFeeVnd: 90_000,
      feeItems: [{ feeItemId: 'fee-helmet', quantity: 1 }],
      damages: [],
      rentRefund: null,
      pickup: null,
    });
    expect(await screen.findByTestId('location')).toHaveTextContent('/contracts/contract-1');
  });

  it('asks a reason for a late fee written below the listed one', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await startReturn(user);
    const paper = screen.getByLabelText(label('paperLate'));
    await user.clear(paper);
    await user.type(paper, '60000');
    await save(user);
    expect(await screen.findByText(translateVi('contracts.reasonRequired'))).toBeInTheDocument();
    expect(sent).toHaveLength(0);
    await user.type(screen.getByLabelText(label('reason')), 'Khách quen');
    await save(user);
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ paperLateFeeVnd: 60_000, adjustmentReason: 'Khách quen' });
  });

  it('shows what the guest pays when the charges pass the deposit', async () => {
    serve();
    renderPage();
    const user = userEvent.setup();
    await startReturn(user, ON_TIME);
    expect(screen.queryByLabelText(translateVi('contracts.method'))).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: label('addDamage') }));
    await user.type(screen.getByLabelText(label('damage')), 'Vỡ đèn');
    await user.type(screen.getByLabelText(label('damageAmount')), '2500000');
    expect(await screen.findByText(label('guestPays', { amount: 500_000 }))).toBeInTheDocument();
    expect(screen.getByLabelText(translateVi('contracts.method'))).toBeInTheDocument();
  });

  it('says on the page when an item of the fee table is chosen twice', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await startReturn(user, ON_TIME);
    for (const index of [0, 1]) {
      await user.click(screen.getByRole('button', { name: label('addFee') }));
      await user.selectOptions(
        screen.getAllByLabelText(label('feeItem'))[index] as HTMLElement,
        'fee-helmet',
      );
    }
    await save(user);
    expect(await screen.findByText(translateVi('validation.feeItemsRepeated'))).toBeInTheDocument();
    expect(sent).toHaveLength(0);
  });

  it('sends no foreign cash once the guest no longer pays on top', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await startReturn(user, ON_TIME);
    await user.click(screen.getByRole('button', { name: label('addDamage') }));
    await user.type(screen.getByLabelText(label('damage')), 'Vỡ đèn');
    await user.type(screen.getByLabelText(label('damageAmount')), '2500000');
    await user.click(
      await screen.findByRole('switch', { name: translateVi('contracts.foreignOn') }),
    );
    await user.click(screen.getByRole('button', { name: label('removeLine') }));
    await save(user);
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ damages: [], payment: { method: 'CASH', foreignCash: null } });
  });

  it('refunds rent only with a reason', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await startReturn(user, ON_TIME);
    await user.click(screen.getByLabelText(label('refundOn')));
    await user.type(screen.getByLabelText(label('refundAmount')), '100000');
    await save(user);
    expect(await screen.findByText(translateVi('validation.reasonRequired'))).toBeInTheDocument();
    expect(sent).toHaveLength(0);
    await user.type(screen.getByLabelText(label('refundReason')), 'Trả sớm');
    await save(user);
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ rentRefund: { amountVnd: 100_000, reason: 'Trả sớm' } });
  });

  it('lists the return photos before saving', async () => {
    serve();
    renderPage();
    await screen.findByLabelText(label('returnedAt'));
    expect(await screen.findAllByText(translateVi('contracts.page.photoMissing'))).toHaveLength(5);
  });

  it('sends the same request id again after a lost answer', async () => {
    const sent = serve([() => HttpResponse.error()]);
    renderPage();
    const user = userEvent.setup();
    await startReturn(user, ON_TIME);
    await save(user);
    await waitFor(() => expect(sent).toHaveLength(1));
    await save(user);
    await waitFor(() => expect(sent).toHaveLength(2));
    const [first, second] = sent as { requestId: string }[];
    expect(second?.requestId).toBe(first?.requestId);
  });
});
