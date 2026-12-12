import type { HoldCheckResponse } from '@motorent/contracts/holds';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http, type HttpResponseResolver } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LocationProbe } from '~/testing/location-probe';
import {
  apiUrl,
  bikeModelFixture,
  customerFixture,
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
import { HoldFormPage } from './hold-form-page';

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`holds.${key}`, values);
const HOTEL = 'Khách sạn Biển Xanh, Sơn Trà';

interface Sent {
  path: string;
  body: unknown;
}

function serve({
  conflicts = { conflicts: [] },
  estimate = () =>
    HttpResponse.json({
      id: 'estimate-1',
      locationId: 'loc-1',
      address: HOTEL,
      distanceMeters: 3_400,
      createdAt: '2026-12-20T00:00:00.000Z',
    }),
}: { conflicts?: HoldCheckResponse; estimate?: HttpResponseResolver } = {}) {
  const sent: Sent[] = [];
  const record = (path: string) => async (request: Request) => {
    const body: unknown = await request.json();
    sent.push({ path, body });
    return body;
  };
  mswServer.use(
    signedInAs(staffUser),
    http.get(apiUrl('/fleet'), () =>
      HttpResponse.json({
        bikeModels: [bikeModelFixture()],
        vehicles: [
          vehicleFixture(),
          vehicleFixture({
            id: 'vehicle-2',
            plate: '43B1-999.99',
            technicalStatus: 'IN_MAINTENANCE',
          }),
          vehicleFixture({ id: 'vehicle-3', plate: '43B1-000.00', isActive: false }),
        ],
      }),
    ),
    http.get(apiUrl('/settings'), () =>
      HttpResponse.json({
        ...shopSettingsFixture,
        openingHours: shopSettingsFixture.openingHours?.map((day) =>
          day.day === 'MON' ? { ...day, opensAt: '07:30' } : day,
        ),
      }),
    ),
    http.get(apiUrl('/customers'), ({ request }) => {
      const q = new URL(request.url).searchParams.get('q') ?? '';
      const jane = customerFixture();
      return HttpResponse.json({ data: 'jane smith'.includes(q.toLowerCase()) ? [jane] : [] });
    }),
    http.post(apiUrl('/customers'), async ({ request }) => {
      const body = (await record('/customers')(request)) as object;
      return HttpResponse.json(customerFixture({ ...body, id: 'customer-9' }), { status: 201 });
    }),
    http.post(apiUrl('/holds/check'), async ({ request }) => {
      await record('/holds/check')(request);
      return HttpResponse.json(conflicts);
    }),
    http.post(apiUrl('/holds'), async ({ request }) => {
      await record('/holds')(request);
      return HttpResponse.json(holdFixture({ id: 'hold-9' }), { status: 201 });
    }),
    http.post(apiUrl('/delivery/estimate'), async (info) => {
      await record('/delivery/estimate')(info.request.clone());
      return estimate(info);
    }),
    http.get(apiUrl('/holds/:id'), () => HttpResponse.json(holdFixture())),
    http.post(apiUrl('/holds/:id/cancel'), async ({ request }) => {
      await record('/holds/cancel')(request);
      return HttpResponse.json(holdFixture({ status: 'CANCELLED' }));
    }),
  );
  return sent;
}

const sentTo = (sent: Sent[], path: string) => sent.filter((item) => item.path === path);

function renderAt(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/holds/new" element={<HoldFormPage />} />
      <Route path="/holds/:id" element={<HoldFormPage />} />
      <Route path="*" element={<LocationProbe />} />
    </Routes>,
    { route },
  );
}

/** The amount on a row of the quote ("Giá thuê", "Phí giao", "Tổng"). */
const quoted = (term: string) =>
  screen.getByText(label(`quote.${term}`), { selector: 'dt' }).nextElementSibling?.textContent;

async function pickJane(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText(label('findCustomer')), 'smi');
  await user.click(await screen.findByRole('button', { name: /Jane Smith/ }));
}

async function save(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: label('submitCreate') }));
}

describe('HoldFormPage', () => {
  it("holds a bike from the shop's opening time on its own clock", async () => {
    const sent = serve();
    renderAt('/holds/new?date=2026-12-21');
    const user = userEvent.setup();
    await pickJane(user);
    expect(screen.getByRole('button', { name: label('changeCustomer') })).toBeInTheDocument();
    const vehicle = screen.getByLabelText(label('vehicle'));
    expect(within(vehicle).queryByText(/43B1-000\.00/)).not.toBeInTheDocument();
    expect(
      within(vehicle).getByRole('option', { name: new RegExp(label('inMaintenance')) }),
    ).toHaveValue('vehicle-2');
    await user.selectOptions(vehicle, 'vehicle-1');
    expect(screen.getByLabelText(label('pickupAt'))).toHaveValue('2026-12-21T07:30');
    expect(screen.getByLabelText(label('returnAt'))).toHaveValue('2026-12-22T07:30');
    await save(user);
    expect(await screen.findByTestId('location')).toHaveTextContent('/holds');
    expect(sentTo(sent, '/holds/check')[0]?.body).toEqual({
      vehicleId: 'vehicle-1',
      pickupAt: '2026-12-21T00:30:00.000Z',
      returnAt: '2026-12-22T00:30:00.000Z',
      holdId: null,
    });
    expect(sentTo(sent, '/holds')[0]?.body).toEqual({
      vehicleId: 'vehicle-1',
      customerId: 'customer-1',
      pickupAt: '2026-12-21T00:30:00.000Z',
      returnAt: '2026-12-22T00:30:00.000Z',
      delivery: null,
      note: '',
      acknowledgeConflicts: false,
    });
  });

  it('quotes the listed price and the fee for the distance the service found', async () => {
    const sent = serve();
    renderAt('/holds/new?date=2026-12-21&vehicleId=vehicle-1');
    const user = userEvent.setup();
    await pickJane(user);
    fireEvent.change(screen.getByLabelText(label('returnAt')), {
      target: { value: '2026-12-24T07:30' },
    });
    expect(quoted('rent')).toBe('450.000 đ');
    await user.click(screen.getByLabelText(label('deliveryOn')));
    await user.type(screen.getByLabelText(label('address')), HOTEL);
    await user.click(screen.getByRole('button', { name: label('estimate') }));
    await waitFor(() => expect(screen.getByLabelText(label('distance'))).toHaveValue('3,4'));
    expect(sentTo(sent, '/delivery/estimate')[0]?.body).toEqual({
      locationId: 'loc-1',
      address: HOTEL,
    });
    expect(quoted('deliveryFee')).toBe('15.000 đ');
    expect(quoted('total')).toBe('465.000 đ');
    expect(screen.queryByText(label('manualDistance', { km: '3,4' }))).not.toBeInTheDocument();
    await user.clear(screen.getByLabelText(label('distance')));
    await user.type(screen.getByLabelText(label('distance')), '5');
    expect(screen.getByText(label('manualDistance', { km: '3,4' }))).toBeInTheDocument();
    expect(quoted('deliveryFee')).toBe('45.000 đ');
    await save(user);
    await screen.findByTestId('location');
    expect(sentTo(sent, '/holds')[0]?.body).toMatchObject({
      delivery: { address: HOTEL, distanceMeters: 5_000, estimateId: 'estimate-1' },
    });
  });

  it('lets staff type the distance when the service cannot give it', async () => {
    const sent = serve({ estimate: () => problem(503, 'DISTANCE_UNAVAILABLE') });
    renderAt('/holds/new?date=2026-12-21&vehicleId=vehicle-1');
    const user = userEvent.setup();
    await pickJane(user);
    await user.click(screen.getByLabelText(label('deliveryOn')));
    await user.type(screen.getByLabelText(label('address')), HOTEL);
    await user.click(screen.getByRole('button', { name: label('estimate') }));
    expect(await screen.findByText(translateVi('errors.DISTANCE_UNAVAILABLE'))).toBeInTheDocument();
    await user.type(screen.getByLabelText(label('distance')), '3,4');
    await save(user);
    await screen.findByTestId('location');
    expect(sentTo(sent, '/holds')[0]?.body).toMatchObject({
      delivery: { address: HOTEL, distanceMeters: 3_400, estimateId: null },
    });
  });

  it('warns of a clash before holding, and holds anyway only when told to', async () => {
    const sent = serve({
      conflicts: {
        conflicts: [
          {
            kind: 'HOLD',
            holdId: 'hold-7',
            customerName: 'Tom Baker',
            pickupAt: '2026-12-21T03:00:00.000Z',
            returnAt: '2026-12-23T03:00:00.000Z',
          },
          { kind: 'MAINTENANCE' },
        ],
      },
    });
    renderAt('/holds/new?date=2026-12-21&vehicleId=vehicle-1');
    const user = userEvent.setup();
    await pickJane(user);
    await save(user);
    const warning = await screen.findByRole('alert');
    expect(within(warning).getByText(/Tom Baker/)).toBeInTheDocument();
    expect(within(warning).getByText(label('conflictMaintenance'))).toBeInTheDocument();
    await user.click(within(warning).getByRole('button', { name: label('revise') }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(sentTo(sent, '/holds')).toHaveLength(0);
    await save(user);
    await user.click(await screen.findByRole('button', { name: label('holdAnyway') }));
    await screen.findByTestId('location');
    expect(sentTo(sent, '/holds')).toHaveLength(1);
    expect(sentTo(sent, '/holds')[0]?.body).toMatchObject({ acknowledgeConflicts: true });
  });

  it('shows the clash when someone held the bike between the check and the save', async () => {
    serve();
    let checks = 0;
    mswServer.use(
      http.post(apiUrl('/holds/check'), () => {
        checks += 1;
        return HttpResponse.json({
          conflicts:
            checks === 1
              ? []
              : [
                  {
                    kind: 'HOLD',
                    holdId: 'hold-7',
                    customerName: 'Tom Baker',
                    pickupAt: '2026-12-21T03:00:00.000Z',
                    returnAt: '2026-12-23T03:00:00.000Z',
                  },
                ],
        });
      }),
      http.post(apiUrl('/holds'), () => problem(409, 'SCHEDULE_CONFLICT')),
    );
    renderAt('/holds/new?date=2026-12-21&vehicleId=vehicle-1');
    const user = userEvent.setup();
    await pickJane(user);
    await save(user);
    const warning = await screen.findByRole('alert');
    expect(within(warning).getByText(/Tom Baker/)).toBeInTheDocument();
    expect(checks).toBe(2);
  });

  it('forgets a clash once the times change, and checks the new times', async () => {
    const sent = serve({
      conflicts: {
        conflicts: [
          {
            kind: 'HOLD',
            holdId: 'hold-7',
            customerName: 'Tom Baker',
            pickupAt: '2026-12-21T03:00:00.000Z',
            returnAt: '2026-12-23T03:00:00.000Z',
          },
        ],
      },
    });
    renderAt('/holds/new?date=2026-12-21&vehicleId=vehicle-1');
    const user = userEvent.setup();
    await pickJane(user);
    await save(user);
    expect(await screen.findByRole('alert')).toHaveTextContent('Tom Baker');
    fireEvent.change(screen.getByLabelText(label('pickupAt')), {
      target: { value: '2026-12-21T12:00' },
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await save(user);
    await screen.findByRole('alert');
    expect(sentTo(sent, '/holds/check')[1]?.body).toMatchObject({
      pickupAt: '2026-12-21T05:00:00.000Z',
    });
    expect(sentTo(sent, '/holds')).toHaveLength(0);
  });

  it('ignores a distance that comes back after the address was changed', async () => {
    let answer: () => void = () => undefined;
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    const sent = serve({
      estimate: async () => {
        await answered;
        return HttpResponse.json({
          id: 'estimate-1',
          locationId: 'loc-1',
          address: HOTEL,
          distanceMeters: 3_400,
          createdAt: '2026-12-20T00:00:00.000Z',
        });
      },
    });
    renderAt('/holds/new?date=2026-12-21&vehicleId=vehicle-1');
    const user = userEvent.setup();
    await pickJane(user);
    await user.click(screen.getByLabelText(label('deliveryOn')));
    await user.type(screen.getByLabelText(label('address')), HOTEL);
    await user.click(screen.getByRole('button', { name: label('estimate') }));
    await waitFor(() => expect(sentTo(sent, '/delivery/estimate')).toHaveLength(1));
    await user.type(screen.getByLabelText(label('address')), ', phòng 12');
    answer();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.getByLabelText(label('distance'))).toHaveValue('');
    await user.type(screen.getByLabelText(label('distance')), '4');
    await save(user);
    await screen.findByTestId('location');
    expect(sentTo(sent, '/holds')[0]?.body).toMatchObject({
      delivery: { address: `${HOTEL}, phòng 12`, distanceMeters: 4_000, estimateId: null },
    });
  });

  it('drops a distance the api no longer accepts for the hold, and says why', async () => {
    serve();
    const patched: unknown[] = [];
    mswServer.use(
      http.get(apiUrl('/holds/:id'), () =>
        HttpResponse.json(
          holdFixture({
            delivery: {
              address: HOTEL,
              distanceMeters: 3_400,
              routedDistanceMeters: 3_400,
              estimateId: 'estimate-1',
            },
          }),
        ),
      ),
      http.patch(apiUrl('/holds/:id'), async ({ request }) => {
        patched.push(await request.json());
        return patched.length === 1
          ? problem(400, 'VALIDATION_FAILED', {
              errors: [{ field: 'delivery.estimateId', message: 'estimateMismatch' }],
            })
          : HttpResponse.json(holdFixture());
      }),
    );
    renderAt('/holds/hold-1');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: translateVi('common.save') }));
    expect(await screen.findByText(translateVi('validation.estimateMismatch'))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    await screen.findByTestId('location');
    expect(patched[1]).toMatchObject({
      delivery: { address: HOTEL, distanceMeters: 3_400, estimateId: null },
    });
  });

  it('turns a hold still held into a contract', async () => {
    serve();
    renderAt('/holds/hold-1');
    const link = await screen.findByRole('link', { name: translateVi('contracts.fromHold') });
    expect(link).toHaveAttribute('href', '/contracts/new?holdId=hold-1');
  });

  it('adds a new guest without leaving the hold, and picks them', async () => {
    const sent = serve();
    renderAt('/holds/new?date=2026-12-21&vehicleId=vehicle-1');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('newCustomer') }));
    await user.type(screen.getByLabelText(translateVi('customers.fullName')), 'Tom Baker');
    await user.type(screen.getByLabelText(translateVi('customers.phone')), '+61 412 345 678');
    await user.click(screen.getByRole('button', { name: label('saveCustomer') }));
    expect(await screen.findByText('Tom Baker')).toBeInTheDocument();
    expect(sentTo(sent, '/customers')[0]?.body).toMatchObject({
      fullName: 'Tom Baker',
      phone: '+61 412 345 678',
      phoneHasWhatsApp: false,
      documentType: null,
    });
    await save(user);
    await screen.findByTestId('location');
    expect(sentTo(sent, '/holds')[0]?.body).toMatchObject({ customerId: 'customer-9' });
  });

  it('saves the new guest, not the hold, on Enter in their fields', async () => {
    const sent = serve();
    renderAt('/holds/new?date=2026-12-21&vehicleId=vehicle-1');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('newCustomer') }));
    await user.type(screen.getByLabelText(translateVi('customers.fullName')), 'Tom Baker');
    await user.type(
      screen.getByLabelText(translateVi('customers.phone')),
      '+61 412 345 678{Enter}',
    );
    expect(
      await screen.findByRole('button', { name: label('changeCustomer') }),
    ).toBeInTheDocument();
    expect(sentTo(sent, '/customers')).toHaveLength(1);
    expect(sentTo(sent, '/holds/check')).toHaveLength(0);
  });

  it('cancels a hold with a reason, then goes back to the list', async () => {
    const sent = serve();
    renderAt('/holds/hold-1');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('cancelHold') }));
    const dialog = screen.getByRole('dialog', { name: label('cancelTitle') });
    await user.type(within(dialog).getByLabelText(label('cancelReason')), 'Khách đổi lịch');
    await user.click(within(dialog).getByRole('button', { name: label('confirmCancel') }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/holds');
    expect(sentTo(sent, '/holds/cancel')[0]?.body).toEqual({ reason: 'Khách đổi lịch' });
  });

  it('links a converted hold to its contract', async () => {
    serve();
    mswServer.use(
      http.get(apiUrl('/holds/:id'), () =>
        HttpResponse.json(holdFixture({ status: 'CONVERTED', contractId: 'contract-1' })),
      ),
    );
    renderAt('/holds/hold-1');
    expect(await screen.findByRole('link', { name: label('viewContract') })).toHaveAttribute(
      'href',
      '/contracts/contract-1',
    );
  });
});
