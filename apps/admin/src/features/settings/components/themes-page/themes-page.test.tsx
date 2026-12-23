import { DEFAULT_THEME_SETTINGS, THEME_KEYS, type ThemeKey } from '@motorent/contracts/themes';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '~/app/app-routes';
import {
  apiUrl,
  ownerUser,
  problem,
  publicSiteFixture,
  shopSettingsFixture,
  signedInAs,
  staffUser,
} from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`themes.${key}`, values);

function serve(
  options: {
    themes?: typeof DEFAULT_THEME_SETTINGS;
    activeTheme?: ThemeKey | null;
    onPut?: (body: unknown) => Response;
  } = {},
) {
  const { themes = DEFAULT_THEME_SETTINGS, activeTheme = null, onPut } = options;
  mswServer.use(
    signedInAs(ownerUser),
    http.get(apiUrl('/settings'), () => HttpResponse.json({ ...shopSettingsFixture, themes })),
    http.get(apiUrl('/public/site'), () =>
      HttpResponse.json({ ...publicSiteFixture, activeTheme }),
    ),
    http.put(apiUrl('/settings/themes'), async ({ request }) => {
      const body: unknown = await request.json();
      return onPut ? onPut(body) : HttpResponse.json({ ...shopSettingsFixture, themes: body });
    }),
  );
}

/** The card of one theme: a group named after it. */
async function card(key: ThemeKey) {
  return within(await screen.findByRole('group', { name: label(`names.${key}`) }));
}

describe('ThemesPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-24T03:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the four themes in priority order', async () => {
    serve();
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    await card('TET');
    expect(
      screen.getAllByRole('group').map((group) => group.querySelector('legend')?.textContent),
    ).toEqual(THEME_KEYS.map((key) => label(`names.${key}`)));
  });

  it('shows the next Tết from the lunar calendar', async () => {
    serve();
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const tet = await card('TET');
    expect(tet.getByLabelText(label('from'))).toHaveValue('2027-01-30');
    expect(tet.getByLabelText(label('to'))).toHaveValue('2027-02-12');
    expect(
      tet.getByText(label('status.next', { from: '30/01/2027', to: '12/02/2027' })),
    ).toBeInTheDocument();
    expect(
      tet.getByText(label('anchor.TET', { year: 2027, date: '06/02/2027' })),
    ).toBeInTheDocument();
  });

  it('saves dates as offsets', async () => {
    const sent: unknown[] = [];
    serve({
      onPut: (body) => {
        sent.push(body);
        return HttpResponse.json({ ...shopSettingsFixture, themes: body });
      },
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const tet = await card('TET');
    fireEvent.change(tet.getByLabelText(label('to')), { target: { value: '2027-02-14' } });
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole('button', { name: translateVi('common.save') }));
    expect(await screen.findByText(label('saved'))).toBeInTheDocument();
    expect(sent).toEqual([
      {
        ...DEFAULT_THEME_SETTINGS,
        TET: { enabled: true, startOffset: -7, endOffset: 8 },
      },
    ]);
  });

  it('marks the active theme', async () => {
    serve({ activeTheme: 'CHRISTMAS' });
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const christmas = await card('CHRISTMAS');
    expect(await christmas.findByText(label('status.active'))).toBeInTheDocument();
    const tet = await card('TET');
    expect(tet.queryByText(label('status.active'))).not.toBeInTheDocument();
  });

  it('says there are no dates yet for fireworks', async () => {
    serve();
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const fireworks = await card('FIREWORKS');
    expect(fireworks.getByText(label('status.noDates'))).toBeInTheDocument();
    expect(fireworks.getByText(label('fireworksNote'))).toBeInTheDocument();
  });

  it('warns about an overlap', async () => {
    serve({
      themes: {
        ...DEFAULT_THEME_SETTINGS,
        CHRISTMAS: { enabled: true, startOffset: -5, endOffset: 45 },
      },
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const tet = label('names.TET');
    const christmas = label('names.CHRISTMAS');
    expect(
      await screen.findByText(label('overlap', { first: tet, second: christmas })),
    ).toBeInTheDocument();
  });

  it('has no overlap warning with the defaults', async () => {
    serve();
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    await card('TET');
    expect(screen.queryByText(/được ưu tiên/)).not.toBeInTheDocument();
  });

  it('refuses fireworks longer than 90 days, and sends nothing', async () => {
    const sent: unknown[] = [];
    serve({
      onPut: (body) => {
        sent.push(body);
        return HttpResponse.json(shopSettingsFixture);
      },
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const fireworks = await card('FIREWORKS');
    fireEvent.change(fireworks.getByLabelText(label('from')), { target: { value: '2027-05-25' } });
    fireEvent.change(fireworks.getByLabelText(label('to')), { target: { value: '2027-09-30' } });
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() =>
      expect(fireworks.getByLabelText(label('to'))).toHaveAccessibleDescription(
        translateVi('validation.themeRangeTooLong', { max: 90 }),
      ),
    );
    expect(sent).toEqual([]);
  });

  it('refuses a Tết start too far from its anchor, and sends nothing', async () => {
    const sent: unknown[] = [];
    serve({
      onPut: (body) => {
        sent.push(body);
        return HttpResponse.json(shopSettingsFixture);
      },
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const tet = await card('TET');
    fireEvent.change(tet.getByLabelText(label('from')), { target: { value: '2026-12-08' } });
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() =>
      expect(tet.getByLabelText(label('from'))).toHaveAccessibleDescription(
        translateVi('validation.themeOffsetOutOfRange', { days: 45, anchor: '06/02/2027' }),
      ),
    );
    expect(sent).toEqual([]);
  });

  it('refuses a day outside the years the lunar calendar covers, without crashing', async () => {
    const sent: unknown[] = [];
    serve({
      onPut: (body) => {
        sent.push(body);
        return HttpResponse.json(shopSettingsFixture);
      },
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const tet = await card('TET');
    fireEvent.change(tet.getByLabelText(label('from')), { target: { value: '0001-01-01' } });
    fireEvent.change(tet.getByLabelText(label('to')), { target: { value: '0001-01-02' } });
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() =>
      expect(tet.getByLabelText(label('from'))).toHaveAccessibleDescription(
        translateVi('validation.themeYearOutOfRange', { min: 1801, max: 2198 }),
      ),
    );
    expect(sent).toEqual([]);
  });

  it('shows the 90 days of the fireworks limit when the api refuses the range', async () => {
    serve({
      onPut: () =>
        problem(400, 'VALIDATION_FAILED', {
          errors: [{ field: 'FIREWORKS.endsOn', message: 'themeRangeTooLong' }],
        }),
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const fireworks = await card('FIREWORKS');
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() =>
      expect(fireworks.getByLabelText(label('to'))).toHaveAccessibleDescription(
        translateVi('validation.themeRangeTooLong', { max: 90 }),
      ),
    );
    expect(fireworks.getByLabelText(label('to'))).not.toHaveAccessibleDescription(/\{max\}/);
  });

  it('saves nulls when both fireworks dates are cleared', async () => {
    const sent: unknown[] = [];
    serve({
      themes: {
        ...DEFAULT_THEME_SETTINGS,
        FIREWORKS: { enabled: false, startsOn: '2027-06-01', endsOn: '2027-07-15' },
      },
      onPut: (body) => {
        sent.push(body);
        return HttpResponse.json({ ...shopSettingsFixture, themes: body });
      },
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const fireworks = await card('FIREWORKS');
    expect(fireworks.getByLabelText(label('from'))).toHaveValue('2027-06-01');
    fireEvent.change(fireworks.getByLabelText(label('from')), { target: { value: '' } });
    fireEvent.change(fireworks.getByLabelText(label('to')), { target: { value: '' } });
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole('button', { name: translateVi('common.save') }));
    expect(await screen.findByText(label('saved'))).toBeInTheDocument();
    expect(sent).toEqual([DEFAULT_THEME_SETTINGS]);
  });

  it('asks for the other fireworks date when only one is typed', async () => {
    const sent: unknown[] = [];
    serve({
      onPut: (body) => {
        sent.push(body);
        return HttpResponse.json(shopSettingsFixture);
      },
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const fireworks = await card('FIREWORKS');
    fireEvent.change(fireworks.getByLabelText(label('from')), { target: { value: '2027-06-01' } });
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() =>
      expect(fireworks.getByLabelText(label('to'))).toHaveAccessibleDescription(
        translateVi('validation.themeDatesIncomplete'),
      ),
    );
    expect(sent).toEqual([]);
  });

  it('shows fireworks days that are over as past', async () => {
    serve({
      themes: {
        ...DEFAULT_THEME_SETTINGS,
        FIREWORKS: { enabled: true, startsOn: '2026-06-01', endsOn: '2026-07-15' },
      },
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const fireworks = await card('FIREWORKS');
    expect(
      fireworks.getByText(label('status.past', { from: '01/06/2026', to: '15/07/2026' })),
    ).toBeInTheDocument();
  });

  it('puts Christmas back to its default days: 20 Dec to 1 Jan', async () => {
    serve();
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const christmas = await card('CHRISTMAS');
    fireEvent.change(christmas.getByLabelText(label('to')), { target: { value: '2027-02-01' } });
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(christmas.getByRole('button', { name: label('reset') }));
    expect(christmas.getByLabelText(label('from'))).toHaveValue('2026-12-20');
    expect(christmas.getByLabelText(label('to'))).toHaveValue('2027-01-01');
  });

  it('fills the dates back from the lunar calendar', async () => {
    serve();
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const tet = await card('TET');
    fireEvent.change(tet.getByLabelText(label('to')), { target: { value: '2027-02-14' } });
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(tet.getByRole('button', { name: label('resetLunar') }));
    expect(tet.getByLabelText(label('to'))).toHaveValue('2027-02-12');
    const christmas = await card('CHRISTMAS');
    expect(christmas.getByRole('button', { name: label('reset') })).toBeInTheDocument();
  });

  it("shows the api's refusal under the field", async () => {
    serve({
      onPut: () =>
        problem(400, 'VALIDATION_FAILED', {
          errors: [{ field: 'TET.endOffset', message: 'rangeBackwards' }],
        }),
    });
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    const tet = await card('TET');
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() =>
      expect(tet.getByLabelText(label('to'))).toHaveAccessibleDescription(
        translateVi('validation.rangeBackwards'),
      ),
    );
  });

  it('hides the section from staff', async () => {
    mswServer.use(signedInAs(staffUser));
    renderWithProviders(<AppRoutes />, { route: '/settings/themes' });
    expect(
      await screen.findByRole('heading', { name: translateVi('forbidden.title') }),
    ).toBeInTheDocument();
  });

  it('is linked from the settings page', async () => {
    serve();
    renderWithProviders(<AppRoutes />, { route: '/settings' });
    expect(await screen.findByRole('link', { name: new RegExp(label('title')) })).toHaveAttribute(
      'href',
      '/settings/themes',
    );
  });
});
