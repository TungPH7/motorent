import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocationProbe } from '~/testing/location-probe';
import {
  apiUrl,
  bikeModelFixture,
  contractFixture,
  signedInAs,
  staffUser,
  vehicleFixture,
} from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { SwapPage } from './swap-page';

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`contracts.swap.${key}`, values);

function serve() {
  const sent: unknown[] = [];
  mswServer.use(
    signedInAs(staffUser),
    http.get(apiUrl('/contracts/:id'), () => HttpResponse.json(contractFixture())),
    http.get(apiUrl('/fleet'), () =>
      HttpResponse.json({
        bikeModels: [
          bikeModelFixture(),
          bikeModelFixture({ id: 'model-2', name: 'Honda SH 160', licenseClass: 'A' }),
        ],
        vehicles: [
          vehicleFixture(),
          vehicleFixture({ id: 'vehicle-2', plate: '43B1-222.22', odometerKm: 5_000 }),
          vehicleFixture({ id: 'vehicle-3', plate: '43B1-333.33', bikeModelId: 'model-2' }),
          vehicleFixture({ id: 'vehicle-4', plate: '43B1-444.44', isActive: false }),
        ],
      }),
    ),
    http.post(apiUrl('/holds/check'), () => HttpResponse.json({ conflicts: [] })),
    http.post(apiUrl('/contracts/:id/swaps'), async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(contractFixture(), { status: 201 });
    }),
  );
  return sent;
}

function renderPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/contracts/:id/swap" element={<SwapPage />} />
      <Route path="*" element={<LocationProbe />} />
    </Routes>,
    { route: '/contracts/contract-1/swap' },
  );
}

async function fillSwap(user: ReturnType<typeof userEvent.setup>, vehicleId: string) {
  const bikes = await screen.findByLabelText(label('toVehicle'));
  await user.selectOptions(bikes, vehicleId);
  await user.type(screen.getByLabelText(label('fromOdometer')), '1300');
  await user.type(screen.getByLabelText(label('reason')), 'Xe chết máy');
}

describe('SwapPage', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the seconds of the moment the page opened when the swap time is left as it is', async () => {
    // A payment taken at 14:05:40 (shop time) must stay on the old bike: a swap time cut to 14:05
    // would put it after the swap, on the new one.
    const opened = Date.parse('2026-12-19T07:05:45.000Z');
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['Date'] });
    vi.setSystemTime(opened);
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await fillSwap(user, 'vehicle-2');
    await user.click(screen.getByRole('button', { name: label('submit') }));
    await waitFor(() => expect(sent).toHaveLength(1));
    const { swappedAt } = sent[0] as { swappedAt: string };
    expect(Date.parse(swappedAt)).toBeGreaterThanOrEqual(opened);
    expect(Date.parse(swappedAt)).toBeLessThan(opened + 60_000);
  });

  it('swaps to another bike with both odometers and sends the old one to maintenance', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    const bikes = await screen.findByLabelText(label('toVehicle'));
    const offered = within(bikes)
      .getAllByRole('option')
      .map((option) => option.getAttribute('value'));
    expect(offered).toEqual(['', 'vehicle-2', 'vehicle-3']);
    await fillSwap(user, 'vehicle-2');
    expect(screen.getByLabelText(label('toOdometer'))).toHaveValue('5.000');
    expect(screen.getByLabelText(label('maintenance'))).toBeChecked();
    await user.click(screen.getByRole('button', { name: label('submit') }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({
      toVehicleId: 'vehicle-2',
      fromOdometerKm: 1_300,
      toOdometerKm: 5_000,
      reason: 'Xe chết máy',
      sendOldToMaintenance: true,
      unlicensedAcknowledged: false,
    });
    expect(await screen.findByTestId('location')).toHaveTextContent('/contracts/contract-1');
  });

  it('asks the undertaking when the new model needs a higher licence', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await fillSwap(user, 'vehicle-3');
    await user.click(screen.getByRole('button', { name: label('submit') }));
    expect(
      await screen.findByText(translateVi('contracts.unlicensedRequired')),
    ).toBeInTheDocument();
    expect(sent).toHaveLength(0);
    await user.click(screen.getByLabelText(translateVi('contracts.unlicensedAcknowledged')));
    await user.click(screen.getByRole('button', { name: label('submit') }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ toVehicleId: 'vehicle-3', unlicensedAcknowledged: true });
  });
});
