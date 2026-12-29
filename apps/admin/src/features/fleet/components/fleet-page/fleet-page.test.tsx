import type { Location } from '@motorent/contracts/locations';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { VehicleFormPage } from '../vehicle-form-page/vehicle-form-page';
import {
  apiUrl,
  bikeModelFixture,
  locationFixture,
  ownerUser,
  signedInAs,
  staffUser,
  vehicleFixture,
} from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { FleetPage } from './fleet-page';

function serve(locations: Location[] = [locationFixture()]) {
  const vehicles = [
    vehicleFixture(),
    vehicleFixture({ id: 'vehicle-2', plate: '43B1-999.99', isActive: false }),
  ];
  mswServer.use(
    http.get(apiUrl('/fleet'), () =>
      HttpResponse.json({ bikeModels: [bikeModelFixture()], vehicles }),
    ),
    http.get(apiUrl('/locations'), () => HttpResponse.json({ data: locations })),
  );
  return vehicles;
}

function renderFleet() {
  return renderWithProviders(
    <Routes>
      <Route path="/fleet" element={<FleetPage />} />
      <Route path="/fleet/vehicles/:id" element={<VehicleFormPage />} />
    </Routes>,
    { route: '/fleet' },
  );
}

describe('FleetPage', () => {
  it('shows each model with its prices and its vehicles to the owner', async () => {
    mswServer.use(signedInAs(ownerUser));
    serve();
    renderFleet();
    const card = await screen.findByRole('region', { name: 'Honda Lead' });
    expect(within(card).getByText('150.000 đ')).toBeInTheDocument();
    expect(within(card).getByText('2.000.000 đ')).toBeInTheDocument();
    expect(within(card).getByText('43B1-234.56')).toBeInTheDocument();
    // The colour is a code in the data and a word on screen.
    expect(
      within(card).getAllByText(new RegExp(`^${translateVi('fleet.colors.WHITE')} · `)),
    ).not.toHaveLength(0);
    const retired = within(card).getByRole('link', { name: /43B1-999\.99/ });
    expect(within(retired).getByText(translateVi('common.inactive'))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: translateVi('fleet.addVehicle') })).toBeInTheDocument();
    expect(within(card).queryByText(/Cơ sở 1/)).toBeNull();
  });

  it('names the location of each vehicle once there are two in use', async () => {
    mswServer.use(signedInAs(ownerUser));
    serve([locationFixture(), locationFixture({ id: 'loc-2', name: 'Cơ sở 2' })]);
    renderFleet();
    const card = await screen.findByRole('region', { name: 'Honda Lead' });
    expect((await within(card).findAllByText(/Cơ sở 1/)).length).toBeGreaterThan(0);
  });

  it('lets staff flag a vehicle in maintenance, and nothing else', async () => {
    const sent: unknown[] = [];
    const vehicles = serve();
    mswServer.use(
      signedInAs(staffUser),
      http.patch(apiUrl('/vehicles/vehicle-1/technical-status'), async ({ request }) => {
        const body = (await request.json()) as { technicalStatus: 'IN_MAINTENANCE' };
        sent.push(body);
        vehicles[0] = vehicleFixture(body);
        return HttpResponse.json(vehicles[0]);
      }),
    );
    renderFleet();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('link', { name: /43B1-234\.56/ }));
    expect(screen.queryByRole('link', { name: translateVi('fleet.addVehicle') })).toBeNull();
    const toggle = await screen.findByRole('switch', { name: translateVi('fleet.inMaintenance') });
    expect(screen.queryByRole('button', { name: translateVi('common.save') })).toBeNull();
    fireEvent.click(toggle);
    // The switch moves with the tap, not once the api answers.
    expect(toggle).toBeChecked();
    await waitFor(() => expect(sent).toEqual([{ technicalStatus: 'IN_MAINTENANCE' }]));
    expect(toggle).toBeChecked();

    await user.click(screen.getByRole('link', { name: translateVi('fleet.back') }));
    const row = await screen.findByRole('link', { name: /43B1-234\.56/ });
    expect(within(row).getByText(translateVi('fleet.statuses.IN_MAINTENANCE'))).toBeInTheDocument();
  });

  it('hides the add buttons from staff', async () => {
    mswServer.use(signedInAs(staffUser));
    serve();
    renderFleet();
    await screen.findByRole('region', { name: 'Honda Lead' });
    expect(screen.queryByRole('link', { name: translateVi('fleet.addVehicle') })).toBeNull();
    expect(screen.queryByRole('link', { name: translateVi('fleet.addModel') })).toBeNull();
  });
});
