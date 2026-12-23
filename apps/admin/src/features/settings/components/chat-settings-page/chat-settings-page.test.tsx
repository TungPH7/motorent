import { CHAT_APPS, DEFAULT_SECOND_APP, SECOND_APP_CHOICES } from '@motorent/contracts/chat';
import { screen, waitFor, within } from '@testing-library/react';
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

const label = (key: string, values?: Record<string, string>) => translateVi(`chat.${key}`, values);
const app = (name: string) => translateVi(`chat.apps.${name}`);

function serve(onPut: (body: unknown) => Response) {
  mswServer.use(
    signedInAs(ownerUser),
    http.get(apiUrl('/settings'), () => HttpResponse.json(shopSettingsFixture)),
    http.get(apiUrl('/photos'), () => HttpResponse.json({ data: [] })),
    http.put(apiUrl('/settings/chat'), async ({ request }) => onPut(await request.json())),
  );
}

describe('ChatSettingsPage', () => {
  it('saves the channels switched on with their handles', async () => {
    const sent: unknown[] = [];
    serve((body) => {
      sent.push(body);
      return HttpResponse.json({ ...shopSettingsFixture, ...(body as object) });
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/chat' });
    const user = userEvent.setup();
    await user.click(await screen.findByLabelText(label('enable', { app: app('WHATSAPP') })));
    await user.type(screen.getByLabelText(label('handleLabels.WHATSAPP')), '+84 905 123 456');
    await user.type(screen.getByLabelText(label('reviewUrl')), 'https://g.page/r/fake/review');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    expect(await screen.findByText(label('saved'))).toBeInTheDocument();
    expect(sent).toEqual([
      {
        chatChannels: CHAT_APPS.map((name) =>
          name === 'WHATSAPP'
            ? { app: name, handle: '84905123456', enabled: true }
            : { app: name, handle: '', enabled: false },
        ),
        secondApps: DEFAULT_SECOND_APP,
        googleReviewUrl: 'https://g.page/r/fake/review',
        googleRating: null,
      },
    ]);
  });

  it('saves the Google rating typed with a comma or a dot', async () => {
    const sent: unknown[] = [];
    serve((body) => {
      sent.push(body);
      return HttpResponse.json({ ...shopSettingsFixture, ...(body as object) });
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/chat' });
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(label('googleStars')), '4,8');
    await user.type(screen.getByLabelText(label('googleReviewCount')), '120');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    expect(await screen.findByText(label('saved'))).toBeInTheDocument();
    expect(sent).toMatchObject([{ googleRating: { stars: 4.8, reviewCount: 120 } }]);
    await user.clear(screen.getByLabelText(label('googleStars')));
    await user.type(screen.getByLabelText(label('googleStars')), '4.5');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1]).toMatchObject({ googleRating: { stars: 4.5, reviewCount: 120 } });
  });

  it('asks for the review count when only the score is typed, and sends nothing', async () => {
    const sent: unknown[] = [];
    serve((body) => {
      sent.push(body);
      return HttpResponse.json(shopSettingsFixture);
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/chat' });
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(label('googleStars')), '4,8');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() =>
      expect(screen.getByLabelText(label('googleReviewCount'))).toHaveAccessibleDescription(
        translateVi('validation.required'),
      ),
    );
    expect(sent).toEqual([]);
  });

  it('explains a score with more than one decimal', async () => {
    const sent: unknown[] = [];
    serve((body) => {
      sent.push(body);
      return HttpResponse.json(shopSettingsFixture);
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/chat' });
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(label('googleStars')), '4,85');
    await user.type(screen.getByLabelText(label('googleReviewCount')), '120');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() =>
      expect(screen.getByLabelText(label('googleStars'))).toHaveAccessibleDescription(
        translateVi('validation.ratingStep'),
      ),
    );
    expect(sent).toEqual([]);
  });

  it('saves the second app chosen for a language, listing every app but WhatsApp', async () => {
    const sent: unknown[] = [];
    serve((body) => {
      sent.push(body);
      return HttpResponse.json({ ...shopSettingsFixture, ...(body as object) });
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/chat' });
    const user = userEvent.setup();
    const korean = await screen.findByLabelText(translateVi('content.locales.ko'));
    expect(screen.getAllByRole('combobox')).toHaveLength(6);
    expect(
      within(korean)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(SECOND_APP_CHOICES.map((name) => app(name)));
    expect(korean).toHaveValue('KAKAOTALK');
    await user.selectOptions(korean, 'LINE');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    expect(await screen.findByText(label('saved'))).toBeInTheDocument();
    expect(sent).toMatchObject([{ secondApps: { ...DEFAULT_SECOND_APP, ko: 'LINE' } }]);
  });

  it("shows the api's refusal at the channel's own field", async () => {
    serve(() =>
      problem(400, 'VALIDATION_FAILED', {
        errors: [
          { field: `chatChannels.${CHAT_APPS.indexOf('ZALO')}.handle`, message: 'chatHandle' },
        ],
      }),
    );
    renderWithProviders(<AppRoutes />, { route: '/settings/chat' });
    const user = userEvent.setup();
    await user.click(await screen.findByLabelText(label('enable', { app: app('ZALO') })));
    await user.type(screen.getByLabelText(label('handleLabels.ZALO')), '0905123456');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() =>
      expect(screen.getByLabelText(label('handleLabels.ZALO'))).toHaveAccessibleDescription(
        translateVi('validation.chatHandle'),
      ),
    );
  });

  it('refuses a channel switched on with no handle before sending', async () => {
    const sent: unknown[] = [];
    serve((body) => {
      sent.push(body);
      return HttpResponse.json(shopSettingsFixture);
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/chat' });
    const user = userEvent.setup();
    await user.click(await screen.findByLabelText(label('enable', { app: app('LINE') })));
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() =>
      expect(screen.getByLabelText(label('handleLabels.LINE'))).toHaveAccessibleDescription(
        translateVi('validation.chatHandle'),
      ),
    );
    expect(sent).toEqual([]);
  });

  it('hides the section from staff', async () => {
    mswServer.use(signedInAs(staffUser));
    renderWithProviders(<AppRoutes />, { route: '/settings/chat' });
    expect(
      await screen.findByRole('heading', { name: translateVi('forbidden.title') }),
    ).toBeInTheDocument();
  });

  it('is linked from the settings page', async () => {
    serve(() => HttpResponse.json(shopSettingsFixture));
    renderWithProviders(<AppRoutes />, { route: '/settings' });
    expect(await screen.findByRole('link', { name: new RegExp(label('title')) })).toHaveAttribute(
      'href',
      '/settings/chat',
    );
  });
});
