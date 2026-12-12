import type { CustomerDetail } from '@motorent/contracts/customers';
import type { BikeModel } from '@motorent/contracts/fleet';
import type { Hold } from '@motorent/contracts/holds';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LocationProbe } from '~/testing/location-probe';
import {
  apiUrl,
  bikeModelFixture,
  contractFixture,
  customerFixture,
  driverFixture,
  holdFixture,
  problem,
  shopSettingsFixture,
  signedInAs,
  staffUser,
  vehicleFixture,
} from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ContractFormPage } from './contract-form-page';

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`contracts.${key}`, values);
const DAY_MS = 24 * 3_600_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

interface Sent {
  path: string;
  method: string;
  body: unknown;
}

function serve({
  hold = holdFixture(),
  model = bikeModelFixture(),
  customer = { ...customerFixture(), drivers: [driverFixture()], rentalCount: 0 },
  created = () => HttpResponse.json(contractFixture(), { status: 201 }),
}: {
  hold?: Hold;
  model?: BikeModel;
  customer?: CustomerDetail;
  created?: () => Response;
} = {}) {
  const sent: Sent[] = [];
  const record = async (path: string, request: Request) => {
    const body: unknown = await request.clone().json();
    sent.push({ path, method: request.method, body });
    return body;
  };
  mswServer.use(
    signedInAs(staffUser),
    http.get(apiUrl('/fleet'), () =>
      HttpResponse.json({ bikeModels: [model], vehicles: [vehicleFixture()] }),
    ),
    http.get(apiUrl('/settings'), () => HttpResponse.json(shopSettingsFixture)),
    http.get(apiUrl('/holds/:id'), () => HttpResponse.json(hold)),
    http.get(apiUrl('/customers/:id'), () => HttpResponse.json(customer)),
    http.put(apiUrl('/customers/:id'), async ({ request }) => {
      const body = (await record('/customers', request)) as object;
      return HttpResponse.json(customerFixture(body));
    }),
    http.post(apiUrl('/holds/check'), async ({ request }) => {
      await record('/holds/check', request);
      return HttpResponse.json({ conflicts: [] });
    }),
    http.post(apiUrl('/contracts'), async ({ request }) => {
      await record('/contracts', request);
      return created();
    }),
  );
  return sent;
}

const sentTo = (sent: Sent[], path: string) => sent.filter((item) => item.path === path);

function renderAt(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/contracts/new" element={<ContractFormPage />} />
      <Route path="*" element={<LocationProbe />} />
    </Routes>,
    { route },
  );
}

async function fillPaperNumber(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText(label('paperNumber')), 'A-0123');
}

async function save(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: label('submit') }));
}

describe('ContractFormPage', () => {
  it('starts from the hold, and asks why when the paper is below the listed price', async () => {
    const sent = serve();
    renderAt('/contracts/new?holdId=hold-1');
    const user = userEvent.setup();
    await fillPaperNumber(user);
    expect(screen.getByLabelText(translateVi('holds.vehicle'))).toHaveValue('vehicle-1');
    const rider = await screen.findByRole('checkbox', { name: /Jane Smith/ });
    await waitFor(() => expect(rider).toBeChecked());
    const paper = screen.getByLabelText(label('paperRent'));
    await waitFor(() => expect(paper).toHaveValue('450.000'));
    expect(screen.getByLabelText(label('rentPaid'))).toHaveValue('450.000');
    expect(screen.queryByLabelText(label('reasonDiscount'))).not.toBeInTheDocument();

    await user.clear(paper);
    await user.type(paper, '400000');
    expect(screen.getByLabelText(label('rentPaid'))).toHaveValue('400.000');
    await save(user);
    expect(await screen.findByText(label('reasonRequired'))).toBeInTheDocument();
    expect(sentTo(sent, '/contracts')).toHaveLength(0);

    await user.type(screen.getByLabelText(label('reasonDiscount')), 'Khách quen');
    await save(user);
    expect(await screen.findByTestId('location')).toHaveTextContent('/contracts/contract-1');
    expect(sentTo(sent, '/holds/check')[0]?.body).toMatchObject({ holdId: 'hold-1' });
    expect(sentTo(sent, '/contracts')[0]?.body).toMatchObject({
      holdId: 'hold-1',
      paperNumber: 'A-0123',
      customerId: 'customer-1',
      driverIds: ['driver-1'],
      vehicleId: 'vehicle-1',
      paperRentVnd: 400_000,
      paperDeliveryFeeVnd: 0,
      adjustmentReason: 'Khách quen',
      deposit: { amountVnd: 2_000_000, method: 'CASH' },
      payment: { rentVnd: 400_000, method: 'CASH', foreignCash: null },
      pickupOdometerKm: 1_200,
      unlicensedAcknowledged: false,
    });
  });

  it('sends the same request id again after a lost answer, so the contract is entered once', async () => {
    let answers = 0;
    const sent = serve({
      created: () => {
        answers += 1;
        return answers === 1
          ? HttpResponse.error()
          : HttpResponse.json(contractFixture(), { status: 201 });
      },
    });
    renderAt('/contracts/new?holdId=hold-1');
    const user = userEvent.setup();
    await fillPaperNumber(user);
    await waitFor(() => expect(screen.getByRole('checkbox', { name: /Jane Smith/ })).toBeChecked());
    await waitFor(() => expect(screen.getByLabelText(label('paperRent'))).toHaveValue('450.000'));
    await save(user);
    await waitFor(() => expect(sentTo(sent, '/contracts')).toHaveLength(1));
    await save(user);
    expect(await screen.findByTestId('location')).toHaveTextContent('/contracts/contract-1');
    const [first, again] = sentTo(sent, '/contracts').map(
      (item) => (item.body as { requestId?: unknown }).requestId,
    );
    expect(first).toMatch(UUID);
    expect(again).toBe(first);
  });

  it('shows an amount only the api rules refuse at its own field, and says the form needs a look', async () => {
    const sent = serve();
    renderAt('/contracts/new?holdId=hold-1');
    const user = userEvent.setup();
    await fillPaperNumber(user);
    await waitFor(() => expect(screen.getByRole('checkbox', { name: /Jane Smith/ })).toBeChecked());
    await waitFor(() => expect(screen.getByLabelText(label('paperRent'))).toHaveValue('450.000'));
    await user.click(screen.getByRole('switch', { name: label('foreignOn') }));
    await user.type(screen.getByLabelText(label('foreignCurrency')), 'IDR');
    const foreign = screen.getByLabelText(label('foreignAmount'));
    await user.type(foreign, '200000000');
    await save(user);
    await waitFor(() => expect(foreign).toHaveAttribute('aria-invalid', 'true'));
    expect(await screen.findByText(translateVi('common.checkFields'))).toBeInTheDocument();
    expect(sentTo(sent, '/contracts')).toHaveLength(0);
  });

  it('takes the first 30 days of a long rental at pick-up', async () => {
    const pickupAt = '2026-12-21T01:00:00.000Z';
    serve({
      hold: holdFixture({
        pickupAt,
        returnAt: new Date(Date.parse(pickupAt) + 45 * DAY_MS).toISOString(),
      }),
    });
    renderAt('/contracts/new?holdId=hold-1');
    const paper = await screen.findByLabelText(label('paperRent'));
    await waitFor(() => expect(paper).toHaveValue('3.750.000'));
    expect(screen.getByLabelText(label('rentPaid'))).toHaveValue('2.500.000');
    expect(screen.getByText(label('firstPeriodHint', { days: 30 }))).toBeInTheDocument();
  });

  it('asks for the signed undertaking when a rider lacks the licence the model needs', async () => {
    const sent = serve({ model: bikeModelFixture({ licenseClass: 'A' }) });
    renderAt('/contracts/new?holdId=hold-1');
    const user = userEvent.setup();
    await fillPaperNumber(user);
    expect(
      await screen.findByText(
        label('unlicensedRider', { name: 'Jane Smith', held: 'A1', needed: 'A' }),
      ),
    ).toBeInTheDocument();
    await save(user);
    expect(await screen.findByText(label('unlicensedRequired'))).toBeInTheDocument();
    expect(sentTo(sent, '/contracts')).toHaveLength(0);
    await user.click(screen.getByRole('checkbox', { name: label('unlicensedAcknowledged') }));
    await save(user);
    await screen.findByTestId('location');
    expect(sentTo(sent, '/contracts')[0]?.body).toMatchObject({ unlicensedAcknowledged: true });
  });

  it('takes the guest document on the spot when it is missing', async () => {
    const sent = serve({
      customer: {
        ...customerFixture({ documentType: null, documentNumber: null }),
        drivers: [driverFixture()],
        rentalCount: 0,
      },
    });
    renderAt('/contracts/new?holdId=hold-1');
    const user = userEvent.setup();
    expect(await screen.findByText(label('documentNeeded'))).toBeInTheDocument();
    await user.selectOptions(
      screen.getByLabelText(translateVi('customers.documentType')),
      'PASSPORT',
    );
    await user.type(screen.getByLabelText(translateVi('customers.documentNumber')), 'C7654321');
    await user.click(screen.getByRole('button', { name: label('saveDocument') }));
    await waitFor(() => expect(sentTo(sent, '/customers')).toHaveLength(1));
    expect(sentTo(sent, '/customers')[0]?.body).toEqual({
      fullName: 'Jane Smith',
      phone: '+84 905 123 456',
      phoneHasWhatsApp: true,
      nationality: 'GB',
      documentType: 'PASSPORT',
      documentNumber: 'C7654321',
      hotel: 'Khách sạn Biển Xanh',
      emergencyContact: '',
    });
  });

  it('shows a paper number already used under its field', async () => {
    serve({
      created: () =>
        problem(409, 'CONFLICT_PAPER_NUMBER_TAKEN', {
          errors: [{ field: 'paperNumber', message: 'CONFLICT_PAPER_NUMBER_TAKEN' }],
        }),
    });
    renderAt('/contracts/new?holdId=hold-1');
    const user = userEvent.setup();
    await fillPaperNumber(user);
    await waitFor(() => expect(screen.getByLabelText(label('paperRent'))).toHaveValue('450.000'));
    await save(user);
    expect(
      await screen.findByText(translateVi('errors.CONFLICT_PAPER_NUMBER_TAKEN')),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(label('paperNumber'))).toHaveAccessibleDescription(
      translateVi('errors.CONFLICT_PAPER_NUMBER_TAKEN'),
    );
  });
});
