import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { withoutKeys } from '~/lib/object/without-keys';
import { apiUrl, shopSettingsFixture } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { SettingsPage } from './settings-page';

function serve(settings = shopSettingsFixture) {
  const sent: unknown[] = [];
  mswServer.use(
    http.get(apiUrl('/settings'), () => HttpResponse.json(settings)),
    http.put(apiUrl('/settings'), async ({ request }) => {
      const body = (await request.json()) as object;
      sent.push(body);
      // Like the api: the whole settings, the chat ones untouched.
      return HttpResponse.json({ ...shopSettingsFixture, ...body });
    }),
  );
  return sent;
}

async function setFeePerKm(text: string) {
  const user = userEvent.setup();
  const field = await screen.findByLabelText(translateVi('settings.feePerKm'));
  await user.clear(field);
  await user.type(field, text);
  return user;
}

const save = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: translateVi('common.save') }));

describe('SettingsPage', () => {
  it('saves every setting with the new delivery fee and says so', async () => {
    const sent = serve();
    renderWithProviders(<SettingsPage />, { route: '/settings' });
    expect(await screen.findByLabelText(translateVi('settings.shopName'))).toHaveValue('Tiệm Thử');
    const user = await setFeePerKm('20000');
    await save(user);
    expect(await screen.findByText(translateVi('settings.saved'))).toBeInTheDocument();
    // PUT /settings never carries the chat or theme settings: they have their own routes.
    expect(sent).toEqual([
      {
        ...withoutKeys(
          shopSettingsFixture,
          'chatChannels',
          'secondApps',
          'googleReviewUrl',
          'googleRating',
          'themes',
          'measurement',
        ),
        delivery: { freeDistanceMeters: 2_000, feePerKmVnd: 20_000 },
      },
    ]);
  });

  it('works the example out again as the fee changes', async () => {
    serve();
    renderWithProviders(<SettingsPage />, { route: '/settings' });
    expect(await screen.findByText(/3,4 km → 15\.000 đ/)).toBeInTheDocument();
    await setFeePerKm('20000');
    expect(screen.getByText(/3,4 km → 20\.000 đ/)).toBeInTheDocument();
  });

  it('stores the free distance typed in km as metres', async () => {
    const sent = serve();
    renderWithProviders(<SettingsPage />, { route: '/settings' });
    const user = userEvent.setup();
    const field = await screen.findByLabelText(translateVi('settings.freeDistance'));
    expect(field).toHaveValue('2');
    await user.clear(field);
    await user.type(field, '2,5');
    await save(user);
    await screen.findByText(translateVi('settings.saved'));
    expect(sent[0]).toMatchObject({ delivery: { freeDistanceMeters: 2_500 } });
  });

  it('saves the map point pasted from Google Maps, and shows the saved one as lat, lng', async () => {
    const sent = serve({ ...shopSettingsFixture, mapPoint: { lat: 16.0471, lng: 108.2068 } });
    renderWithProviders(<SettingsPage />, { route: '/settings' });
    const user = userEvent.setup();
    const field = await screen.findByLabelText(translateVi('settings.mapPoint'));
    expect(field).toHaveValue('16.0471, 108.2068');
    await user.clear(field);
    await user.click(field);
    await user.paste('16.0544, 108.2022');
    await save(user);
    await screen.findByText(translateVi('settings.saved'));
    expect(sent[0]).toMatchObject({ mapPoint: { lat: 16.0544, lng: 108.2022 } });
  });

  it('sends no map point when the field is empty', async () => {
    const sent = serve();
    renderWithProviders(<SettingsPage />, { route: '/settings' });
    const user = userEvent.setup();
    await screen.findByLabelText(translateVi('settings.mapPoint'));
    await save(user);
    await screen.findByText(translateVi('settings.saved'));
    expect(sent[0]).toMatchObject({ mapPoint: null });
  });

  it('flags a point that cannot be read at its field and sends nothing', async () => {
    const sent = serve();
    renderWithProviders(<SettingsPage />, { route: '/settings' });
    const user = userEvent.setup();
    const field = await screen.findByLabelText(translateVi('settings.mapPoint'));
    await user.click(field);
    await user.paste('108.2022, 16.0544');
    await save(user);
    await waitFor(() =>
      expect(field).toHaveAccessibleDescription(translateVi('validation.mapPointFormat')),
    );
    expect(sent).toEqual([]);
  });

  it('flags closing before opening on that day and sends nothing', async () => {
    const sent = serve();
    renderWithProviders(<SettingsPage />, { route: '/settings' });
    const monday = await screen.findByRole('group', { name: translateVi('settings.weekdays.MON') });
    fireEvent.change(within(monday).getByLabelText(translateVi('settings.closesAt')), {
      target: { value: '07:00' },
    });
    await save(userEvent.setup());
    expect(
      await within(monday).findByText(translateVi('validation.closesBeforeOpens')),
    ).toBeInTheDocument();
    const tuesday = screen.getByRole('group', { name: translateVi('settings.weekdays.TUE') });
    expect(within(tuesday).queryByText(translateVi('validation.closesBeforeOpens'))).toBeNull();
    expect(sent).toEqual([]);
  });

  it('copies Monday to every day', async () => {
    const sent = serve();
    renderWithProviders(<SettingsPage />, { route: '/settings' });
    const monday = await screen.findByRole('group', { name: translateVi('settings.weekdays.MON') });
    fireEvent.change(within(monday).getByLabelText(translateVi('settings.opensAt')), {
      target: { value: '07:30' },
    });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: translateVi('settings.applyToAll') }));
    await save(user);
    await screen.findByText(translateVi('settings.saved'));
    const hours = (sent[0] as typeof shopSettingsFixture).openingHours ?? [];
    expect(hours.map((day) => [day.closed, day.opensAt, day.closesAt])).toEqual(
      Array.from({ length: 7 }, () => [false, '07:30', '20:00']),
    );
  });

  it('starts from default hours when none are set yet', async () => {
    serve({ ...shopSettingsFixture, openingHours: null });
    renderWithProviders(<SettingsPage />, { route: '/settings' });
    const sunday = await screen.findByRole('group', { name: translateVi('settings.weekdays.SUN') });
    expect(
      within(sunday).getByRole('switch', { name: translateVi('settings.open') }),
    ).toBeChecked();
    expect(within(sunday).getByLabelText(translateVi('settings.opensAt'))).toHaveValue('08:00');
  });

  it('links to the fee table and the locations', async () => {
    serve();
    renderWithProviders(<SettingsPage />, { route: '/settings' });
    expect(
      await screen.findByRole('link', { name: new RegExp(translateVi('fees.title')) }),
    ).toHaveAttribute('href', '/settings/fees');
    expect(
      screen.getByRole('link', { name: new RegExp(translateVi('locations.title')) }),
    ).toHaveAttribute('href', '/settings/locations');
  });
});
