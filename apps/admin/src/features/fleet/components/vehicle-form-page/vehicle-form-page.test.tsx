import type { Location } from '@motorent/contracts/locations';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LocationProbe } from '~/testing/location-probe';
import {
  apiUrl,
  bikeModelFixture,
  locationFixture,
  ownerUser,
  problem,
  signedInAs,
  vehicleFixture,
} from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { VehicleFormPage } from './vehicle-form-page';

const label = (key: string) => translateVi(`fleet.${key}`);

function serve(locations: Location[]) {
  const sent: unknown[] = [];
  mswServer.use(
    signedInAs(ownerUser),
    http.get(apiUrl('/fleet'), () =>
      HttpResponse.json({ bikeModels: [bikeModelFixture()], vehicles: [] }),
    ),
    http.get(apiUrl('/locations'), () => HttpResponse.json({ data: locations })),
    http.post(apiUrl('/vehicles'), async ({ request }) => {
      const body = (await request.json()) as object;
      sent.push(body);
      return HttpResponse.json(vehicleFixture(body), { status: 201 });
    }),
  );
  return sent;
}

function renderNew() {
  return renderWithProviders(
    <Routes>
      <Route path="/fleet/vehicles/new" element={<VehicleFormPage />} />
      <Route path="/fleet" element={<LocationProbe />} />
    </Routes>,
    { route: '/fleet/vehicles/new' },
  );
}

async function fill(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText(label('plate')), '43b1 234.56');
  await user.type(screen.getByLabelText(label('color')), 'Trắng');
  fireEvent.change(screen.getByLabelText(label('purchasedOn')), {
    target: { value: '2026-11-02' },
  });
  await user.type(screen.getByLabelText(label('odometerKm')), '120');
  await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
}

describe('VehicleFormPage', () => {
  it('puts the vehicle at the only location without asking', async () => {
    const sent = serve([locationFixture(), locationFixture({ id: 'loc-0', isActive: false })]);
    renderNew();
    const user = userEvent.setup();
    await screen.findByLabelText(label('plate'));
    expect(screen.queryByLabelText(label('location'))).toBeNull();
    await fill(user);
    expect(await screen.findByTestId('location')).toHaveTextContent('/fleet');
    expect(sent).toEqual([
      {
        plate: '43B1 234.56',
        bikeModelId: 'model-1',
        locationId: 'loc-1',
        color: 'Trắng',
        purchasedOn: '2026-11-02',
        purchaseCondition: 'NEW',
        warrantyUntil: null,
        odometerKm: 120,
        technicalStatus: 'AVAILABLE',
      },
    ]);
  });

  it('asks for the location when there are two', async () => {
    serve([locationFixture(), locationFixture({ id: 'loc-2', name: 'Cơ sở 2' })]);
    renderNew();
    const location = await screen.findByLabelText(label('location'));
    // Nothing is picked for the owner, and the field says so in words of its own.
    expect(location).toHaveValue('');
    expect(screen.getByRole('option', { name: label('chooseLocation') })).toBeDisabled();
  });

  it('sends the owner to add a location first when there is none', async () => {
    serve([]);
    renderNew();
    expect(await screen.findByText(label('addLocationFirst'))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: translateVi('locations.add') })).toHaveAttribute(
      'href',
      '/settings/locations',
    );
  });

  it('shows a plate already taken under the plate field', async () => {
    serve([locationFixture()]);
    mswServer.use(
      http.post(apiUrl('/vehicles'), () =>
        problem(409, 'CONFLICT_PLATE_TAKEN', {
          errors: [{ field: 'plate', message: 'CONFLICT_PLATE_TAKEN' }],
        }),
      ),
    );
    renderNew();
    await fill(userEvent.setup());
    expect(await screen.findByText(translateVi('errors.CONFLICT_PLATE_TAKEN'))).toBeInTheDocument();
    expect(screen.getByLabelText(label('plate'))).toHaveAttribute('aria-invalid', 'true');
  });
});
