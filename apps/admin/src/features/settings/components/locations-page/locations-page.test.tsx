import type { Location } from '@motorent/contracts/locations';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiUrl, locationFixture, problem } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { LocationsPage } from './locations-page';

const activeSwitch = (name: string) =>
  screen.findByRole('switch', { name: translateVi('common.activeOf', { name }) });

describe('LocationsPage', () => {
  it('keeps a location in use when the api says vehicles are kept there', async () => {
    mswServer.use(
      http.get(apiUrl('/locations'), () => HttpResponse.json({ data: [locationFixture()] })),
      http.patch(apiUrl('/locations/loc-1'), () =>
        problem(409, 'IN_USE', { errors: [{ field: 'isActive', message: 'IN_USE' }] }),
      ),
    );
    renderWithProviders(<LocationsPage />, { route: '/settings/locations' });
    const toggle = await activeSwitch('Cơ sở 1');
    expect(toggle).toBeChecked();
    await userEvent.setup().click(toggle);
    expect(await screen.findByText(translateVi('errors.IN_USE'))).toBeInTheDocument();
    expect(toggle).toBeChecked();
  });

  it('retires a location with nothing kept there', async () => {
    const sent: unknown[] = [];
    mswServer.use(
      http.get(apiUrl('/locations'), () => HttpResponse.json({ data: [locationFixture()] })),
      http.patch(apiUrl('/locations/loc-1'), async ({ request }) => {
        const body = (await request.json()) as Partial<Location>;
        sent.push(body);
        return HttpResponse.json(locationFixture(body));
      }),
    );
    renderWithProviders(<LocationsPage />, { route: '/settings/locations' });
    const toggle = await activeSwitch('Cơ sở 1');
    fireEvent.click(toggle);
    // The switch moves with the tap, not once the api answers.
    expect(toggle).not.toBeChecked();
    await screen.findByText(translateVi('common.inactive'));
    expect(toggle).not.toBeChecked();
    expect(sent).toEqual([{ name: 'Cơ sở 1', address: '1 Bạch Đằng', isActive: false }]);
  });

  it('adds a location', async () => {
    const locations: Location[] = [];
    mswServer.use(
      http.get(apiUrl('/locations'), () => HttpResponse.json({ data: locations })),
      http.post(apiUrl('/locations'), async ({ request }) => {
        const body = (await request.json()) as { name: string; address: string };
        const created = locationFixture(body);
        locations.push(created);
        return HttpResponse.json(created, { status: 201 });
      }),
    );
    renderWithProviders(<LocationsPage />, { route: '/settings/locations' });
    expect(await screen.findByText(translateVi('locations.empty'))).toBeInTheDocument();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(translateVi('locations.name')), 'Cơ sở An Thượng');
    await user.type(screen.getByLabelText(translateVi('locations.address')), '20 An Thượng 2');
    await user.click(screen.getByRole('button', { name: translateVi('locations.add') }));
    expect(await screen.findByText('Cơ sở An Thượng')).toBeInTheDocument();
  });
});
