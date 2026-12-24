import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '~/app/app-routes';
import {
  apiUrl,
  ownerUser,
  problem,
  shopSettingsFixture,
  signedInAs,
  staffUser,
} from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';

const label = (key: string) => translateVi(`measurement.${key}`);

function serve(onPut: (body: unknown) => Response = () => HttpResponse.json(shopSettingsFixture)) {
  mswServer.use(
    signedInAs(ownerUser),
    http.get(apiUrl('/settings'), () => HttpResponse.json(shopSettingsFixture)),
    http.put(apiUrl('/settings/measurement'), async ({ request }) => onPut(await request.json())),
  );
}

describe('MeasurementPage', () => {
  it('saves the GA4 id and sends the other fields as null', async () => {
    const sent: unknown[] = [];
    serve((body) => {
      sent.push(body);
      return HttpResponse.json({ ...shopSettingsFixture, measurement: body });
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/measurement' });
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(label('ga4Id')), ' G-AB12CD34 ');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    expect(await screen.findByText(label('saved'))).toBeInTheDocument();
    expect(sent).toEqual([
      {
        ga4Id: 'G-AB12CD34',
        adsId: null,
        adsChatLabel: null,
        adsCallLabel: null,
        naverVerification: null,
      },
    ]);
  });

  it('shows the saved ids and explains where to find each one', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/settings'), () =>
        HttpResponse.json({
          ...shopSettingsFixture,
          measurement: { ...shopSettingsFixture.measurement, adsId: 'AW-123456' },
        }),
      ),
    );
    renderWithProviders(<AppRoutes />, { route: '/settings/measurement' });
    expect(await screen.findByLabelText(label('adsId'))).toHaveValue('AW-123456');
    expect(screen.getByLabelText(label('ga4Id'))).toHaveAccessibleDescription(label('ga4IdHint'));
    expect(screen.getByText(label('notice'))).toBeInTheDocument();
  });

  it('flags a malformed Ads id under the field and sends nothing', async () => {
    const sent: unknown[] = [];
    serve((body) => {
      sent.push(body);
      return HttpResponse.json(shopSettingsFixture);
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/measurement' });
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(label('adsId')), 'AW-12a');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() =>
      expect(screen.getByLabelText(label('adsId'))).toHaveAccessibleDescription(
        translateVi('validation.adsIdFormat'),
      ),
    );
    expect(sent).toEqual([]);
  });

  it('shows the api error under the field it names', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/settings'), () => HttpResponse.json(shopSettingsFixture)),
      http.put(apiUrl('/settings/measurement'), () =>
        problem(400, 'VALIDATION_FAILED', {
          errors: [{ field: 'ga4Id', message: 'ga4IdFormat' }],
        }),
      ),
    );
    renderWithProviders(<AppRoutes />, { route: '/settings/measurement' });
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(label('ga4Id')), 'G-AB12CD34');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() =>
      expect(screen.getByLabelText(label('ga4Id'))).toHaveAccessibleDescription(
        translateVi('validation.ga4IdFormat'),
      ),
    );
  });

  it('hides the page from staff', async () => {
    mswServer.use(signedInAs(staffUser));
    renderWithProviders(<AppRoutes />, { route: '/settings/measurement' });
    expect(
      await screen.findByRole('heading', { name: translateVi('forbidden.title') }),
    ).toBeInTheDocument();
  });

  it('is linked from the settings page', async () => {
    serve();
    renderWithProviders(<AppRoutes />, { route: '/settings' });
    expect(await screen.findByRole('link', { name: new RegExp(label('title')) })).toHaveAttribute(
      'href',
      '/settings/measurement',
    );
  });
});
