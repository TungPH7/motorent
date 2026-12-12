import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { addShopDays, shopDate, shopDayStart } from '~/lib/time/shop-time';
import { LocationProbe } from '~/testing/location-probe';
import { apiUrl, signedInAs, staffUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { CalendarPage } from './calendar-page';

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`calendar.${key}`, values);
const HOUR_MS = 3_600_000;
const at = (from: string, hours: number) =>
  new Date(Date.parse(from) + hours * HOUR_MS).toISOString();

function serve({ vehicles = true, extra = [] as object[] } = {}) {
  const asked: { from: string; to: string }[] = [];
  mswServer.use(
    signedInAs(staffUser),
    http.get(apiUrl('/calendar'), ({ request }) => {
      const query = new URL(request.url).searchParams;
      const from = query.get('from') ?? '';
      asked.push({ from, to: query.get('to') ?? '' });
      if (!vehicles) return HttpResponse.json({ vehicles: [], entries: [] });
      return HttpResponse.json({
        vehicles: [
          {
            id: 'vehicle-1',
            plate: '43B1-234.56',
            bikeModelName: 'Honda Lead',
            technicalStatus: 'AVAILABLE',
          },
          {
            id: 'vehicle-2',
            plate: '43B1-999.99',
            bikeModelName: 'Honda Vision',
            technicalStatus: 'IN_MAINTENANCE',
          },
        ],
        entries: [
          {
            kind: 'HOLD',
            holdId: 'hold-1',
            vehicleId: 'vehicle-1',
            customerName: 'Jane Smith',
            pickupAt: at(from, 9),
            returnAt: at(from, 24 + 9),
            overdue: false,
          },
          {
            kind: 'CONTRACT',
            contractId: 'contract-1',
            vehicleId: 'vehicle-1',
            customerName: 'Ana Lima',
            pickupAt: at(from, -48),
            returnAt: at(from, -24),
            overdue: true,
            missingPhotos: true,
            returned: false,
            segment: 0,
          },
          {
            kind: 'HOLD',
            holdId: 'hold-2',
            vehicleId: 'vehicle-2',
            customerName: 'Tom Baker',
            pickupAt: at(from, 9),
            returnAt: at(from, 48 + 9),
            overdue: true,
          },
          ...extra.map((entry) => ({ ...entry, ...shifted(entry, from) })),
        ],
      });
    }),
  );
  return asked;
}

/** Test entries give their times in hours from the window's start. */
function shifted(entry: object, from: string) {
  const hours = entry as { pickupHours?: number; returnHours?: number };
  return {
    pickupAt: at(from, hours.pickupHours ?? 0),
    returnAt: at(from, hours.returnHours ?? 1),
  };
}

function renderCalendar() {
  return renderWithProviders(
    <Routes>
      <Route path="/calendar" element={<CalendarPage />} />
      <Route path="*" element={<LocationProbe />} />
    </Routes>,
    { route: '/calendar' },
  );
}

describe('CalendarPage', () => {
  it('shows a lane per bike with its holds, a missed pick-up in the warning tone', async () => {
    serve();
    renderCalendar();
    const lane = await screen.findByRole('group', { name: /43B1-234\.56/ });
    const jane = within(lane).getByRole('link', { name: /Jane Smith/ });
    expect(jane).toHaveAttribute('href', '/holds/hold-1');
    expect(jane).toHaveAttribute('data-tone', 'neutral');
    const maintenance = screen.getByRole('group', { name: /43B1-999\.99/ });
    expect(within(maintenance).getByText(translateVi('holds.inMaintenance'))).toBeInTheDocument();
    expect(within(maintenance).getByRole('link', { name: /Tom Baker/ })).toHaveAttribute(
      'data-tone',
      'warn',
    );
  });

  it('shows a late rental as busy until now, marked by more than colour', async () => {
    serve();
    renderCalendar();
    const lane = await screen.findByRole('group', { name: /43B1-234\.56/ });
    const ana = within(lane).getByRole('link', { name: /Ana Lima/ });
    expect(ana).toHaveAttribute('href', '/contracts/contract-1');
    expect(ana).toHaveAttribute('data-kind', 'CONTRACT');
    expect(ana).toHaveAttribute('data-tone', 'warn');
    expect(within(ana).getByText(translateVi('contracts.overdue'))).toBeInTheDocument();
    expect(within(ana).getByText(translateVi('calendar.missingPhotos'))).toBeInTheDocument();
    expect(within(lane).getByRole('link', { name: /Jane Smith/ })).toHaveAttribute(
      'data-kind',
      'HOLD',
    );
  });

  it('starts today on the shop clock and moves a week at a time', async () => {
    const asked = serve();
    renderCalendar();
    await screen.findByRole('group', { name: /43B1-234\.56/ });
    const today = shopDayStart(new Date());
    expect(asked[0]).toEqual({
      from: today.toISOString(),
      to: addShopDays(today, 7).toISOString(),
    });
    const todayMarks = () =>
      within(screen.getByRole('list', { name: label('days') }))
        .getAllByRole('listitem')
        .map((item) => item.getAttribute('aria-current'));
    expect(todayMarks()).toEqual(['date', null, null, null, null, null, null]);
    await userEvent.click(screen.getByRole('button', { name: label('nextWeek') }));
    await waitFor(() => expect(asked).toHaveLength(2));
    expect(asked[1]?.from).toBe(addShopDays(today, 7).toISOString());
    expect(todayMarks()).not.toContain('date');
    await userEvent.click(screen.getByRole('button', { name: label('today') }));
    expect(todayMarks()[0]).toBe('date');
  });

  it('opens a new hold for the bike and the day of an empty spot', async () => {
    serve();
    renderCalendar();
    const lane = await screen.findByRole('group', { name: /43B1-234\.56/ });
    const third = shopDate(addShopDays(shopDayStart(new Date()), 2));
    const cells = within(lane).getAllByRole('link', {
      name: new RegExp(label('holdOn', { date: '' }).trim()),
    });
    await userEvent.click(cells[2] ?? lane);
    expect(await screen.findByTestId('location')).toHaveTextContent(
      `/holds/new?vehicleId=vehicle-1&date=${third}`,
    );
  });

  it('says there is no bike yet, with a way to add one', async () => {
    serve({ vehicles: false });
    renderCalendar();
    expect(await screen.findByText(label('noVehicles'))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: label('addVehicle') })).toHaveAttribute(
      'href',
      '/fleet',
    );
  });

  it('draws each bike of a swapped rental, and a returned rental muted', async () => {
    const contract = {
      kind: 'CONTRACT',
      contractId: 'contract-7',
      customerName: 'Kim Lee',
      overdue: false,
      missingPhotos: false,
      returned: false,
    };
    serve({
      extra: [
        { ...contract, vehicleId: 'vehicle-1', segment: 0, pickupHours: 30, returnHours: 40 },
        { ...contract, vehicleId: 'vehicle-2', segment: 1, pickupHours: 40, returnHours: 70 },
        {
          ...contract,
          contractId: 'contract-8',
          customerName: 'Ben Carter',
          vehicleId: 'vehicle-1',
          segment: 0,
          returned: true,
          pickupHours: 80,
          returnHours: 90,
        },
      ],
    });
    renderCalendar();
    const first = await screen.findByRole('group', { name: /43B1-234\.56/ });
    const second = screen.getByRole('group', { name: /43B1-999\.99/ });
    expect(within(first).getByRole('link', { name: /Kim Lee/ })).toHaveAttribute(
      'href',
      '/contracts/contract-7',
    );
    expect(within(second).getByRole('link', { name: /Kim Lee/ })).toHaveAttribute(
      'href',
      '/contracts/contract-7',
    );
    expect(within(first).getByRole('link', { name: /Ben Carter/ })).toHaveAttribute(
      'data-status',
      'RETURNED',
    );
    expect(within(first).getByRole('link', { name: /Kim Lee/ })).not.toHaveAttribute('data-status');
  });
});
