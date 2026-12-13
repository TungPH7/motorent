import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import {
  apiUrl,
  bikeModelFixture,
  contractFixture,
  ownerUser,
  signedInAs,
  staffUser,
  vehicleFixture,
} from '~/testing/msw/handlers';
import { CONTRACT_LIST_LIMIT } from '@motorent/contracts/contracts';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ContractsPage } from './contracts-page';

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`contracts.${key}`, values);

describe('ContractsPage', () => {
  it('lists rentals under way with what still needs doing', async () => {
    mswServer.use(
      signedInAs(staffUser),
      http.get(apiUrl('/contracts'), () =>
        HttpResponse.json({
          truncated: false,
          data: [
            contractFixture({ overdue: true }),
            contractFixture({
              id: 'contract-2',
              paperNumber: 'A-0124',
              customer: { ...contractFixture().customer, fullName: 'Ben Carter' },
              missingPhotoKinds: [],
              unlicensedDriver: true,
            }),
          ],
        }),
      ),
    );
    renderWithProviders(<ContractsPage />, { route: '/contracts' });
    const jane = await screen.findByRole('link', { name: /Jane Smith/ });
    expect(jane).toHaveAttribute('href', '/contracts/contract-1');
    expect(within(jane).getByText(label('overdue'))).toBeInTheDocument();
    expect(within(jane).getByText(label('missingPhotos', { count: 7 }))).toBeInTheDocument();
    expect(within(jane).getByText(/A-0123/)).toBeInTheDocument();
    const ben = screen.getByRole('link', { name: /Ben Carter/ });
    expect(within(ben).queryByText(label('overdue'))).not.toBeInTheDocument();
    expect(within(ben).getByText(label('unlicensed'))).toBeInTheDocument();
  });

  it('lists returned contracts under their own tab', async () => {
    const asked: string[] = [];
    mswServer.use(
      signedInAs(staffUser),
      http.get(apiUrl('/contracts'), ({ request }) => {
        const status = new URL(request.url).searchParams.get('status') ?? 'ACTIVE';
        asked.push(status);
        return HttpResponse.json({
          truncated: false,
          data:
            status === 'RETURNED'
              ? [
                  contractFixture({
                    id: 'contract-9',
                    status: 'RETURNED',
                    customer: { ...contractFixture().customer, fullName: 'Kim Lee' },
                  }),
                ]
              : [contractFixture()],
        });
      }),
    );
    renderWithProviders(<ContractsPage />, { route: '/contracts' });
    expect(await screen.findByRole('link', { name: /Jane Smith/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: label('tabs.RETURNED') }));
    expect(await screen.findByRole('link', { name: /Kim Lee/ })).toHaveAttribute(
      'href',
      '/contracts/contract-9',
    );
    expect(asked).toContain('RETURNED');
  });

  it('looks contracts up by staff, bike, dates and text, kept in the address bar', async () => {
    const asked: URL[] = [];
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/contracts'), ({ request }) => {
        asked.push(new URL(request.url));
        return HttpResponse.json({ truncated: false, data: [contractFixture()] });
      }),
      http.get(apiUrl('/users'), () =>
        HttpResponse.json({
          data: [
            {
              id: 'u-staff',
              username: 'lan',
              displayName: 'Lan',
              role: 'STAFF',
              isActive: true,
              lastLoginAt: null,
              createdAt: '2026-12-01T00:00:00.000Z',
            },
          ],
        }),
      ),
      http.get(apiUrl('/fleet'), () =>
        HttpResponse.json({ bikeModels: [bikeModelFixture()], vehicles: [vehicleFixture()] }),
      ),
    );
    const view = renderWithProviders(<ContractsPage />, { route: '/contracts' });
    const user = userEvent.setup();
    await screen.findByRole('link', { name: /Jane Smith/ });
    await user.click(screen.getByRole('link', { name: label('tabs.ALL') }));
    await user.selectOptions(await screen.findByLabelText(label('filters.staff')), 'u-staff');
    await user.selectOptions(
      await screen.findByLabelText(label('filters.vehicle')),
      vehicleFixture().id,
    );
    await user.type(screen.getByLabelText(label('filters.from')), '2026-12-01');
    await user.type(screen.getByLabelText(label('filters.to')), '2026-12-31');
    await user.type(screen.getByLabelText(label('filters.q')), 'a-0123');
    await user.click(screen.getByRole('button', { name: label('filters.search') }));
    await waitFor(() => {
      const last = asked.at(-1);
      expect(Object.fromEntries(last?.searchParams ?? [])).toEqual({
        status: 'ALL',
        createdById: 'u-staff',
        vehicleId: vehicleFixture().id,
        from: '2026-12-01',
        to: '2026-12-31',
        q: 'a-0123',
      });
    });
    const search = asked.at(-1)?.search ?? '';
    view.unmount();
    renderWithProviders(<ContractsPage />, { route: `/contracts${search}` });
    expect(await screen.findByLabelText(label('filters.q'))).toHaveValue('a-0123');
    expect(screen.getByLabelText(label('filters.from'))).toHaveValue('2026-12-01');
  });

  it('tells the cut-off from the list limit, and says newest only when sorted so', async () => {
    mswServer.use(
      signedInAs(staffUser),
      http.get(apiUrl('/contracts'), () =>
        HttpResponse.json({ truncated: true, data: [contractFixture()] }),
      ),
    );
    const view = renderWithProviders(<ContractsPage />, { route: '/contracts' });
    const limit = CONTRACT_LIST_LIMIT;
    expect(
      await screen.findByText(label('truncated', { limit, order: 'listed' })),
    ).toBeInTheDocument();
    // Rentals under way are listed by return time: "mới nhất" would not be true.
    expect(screen.queryByText(/mới nhất/)).toBeNull();
    view.unmount();
    renderWithProviders(<ContractsPage />, { route: '/contracts?status=ALL' });
    expect(
      await screen.findByText(label('truncated', { limit, order: 'newest' })),
    ).toBeInTheDocument();
  });

  it('folds the filters on a phone and counts the ones on', async () => {
    mswServer.use(
      signedInAs(staffUser),
      http.get(apiUrl('/contracts'), () =>
        HttpResponse.json({ truncated: false, data: [contractFixture()] }),
      ),
    );
    renderWithProviders(<ContractsPage />, {
      route: '/contracts?status=ALL&q=An&vehicleId=vehicle-1',
    });
    const summary = await screen.findByText(label('filters.toggle', { count: 2 }));
    const fold = summary.closest('details');
    expect(fold).not.toBeNull();
    expect(fold).not.toHaveAttribute('open');
  });

  it('clears the lookup form with Bỏ lọc', async () => {
    mswServer.use(
      signedInAs(staffUser),
      http.get(apiUrl('/contracts'), () =>
        HttpResponse.json({ truncated: false, data: [contractFixture()] }),
      ),
    );
    renderWithProviders(<ContractsPage />, { route: '/contracts?status=ALL&q=An' });
    const user = userEvent.setup();
    expect(await screen.findByLabelText(label('filters.q'))).toHaveValue('An');
    await user.click(screen.getByRole('link', { name: label('filters.clear') }));
    await waitFor(() => expect(screen.getByLabelText(label('filters.q'))).toHaveValue(''));
  });

  it('shows the real return time and the missing photos of a returned contract', async () => {
    mswServer.use(
      signedInAs(staffUser),
      http.get(apiUrl('/contracts'), () =>
        HttpResponse.json({
          truncated: false,
          data: [
            contractFixture({
              status: 'RETURNED',
              missingPhotoKinds: [],
              photosComplete: false,
              return: {
                returnedAt: '2026-12-24T07:30:00.000Z',
                odometerKm: 1_400,
                fuelPercent: 50,
                itemsBack: { helmets: 1, raincoats: 1, registrationCopy: true },
                condition: '',
                pickup: null,
                listedLateFeeVnd: 0,
                paperLateFeeVnd: 0,
                listedPickupFeeVnd: 0,
                paperPickupFeeVnd: 0,
                depositRefundVnd: 2_000_000,
                depositRefundMethod: 'CASH',
                createdBy: { id: 'u-staff', displayName: 'Lan' },
                createdAt: '2026-12-24T07:30:00.000Z',
                missingPhotoKinds: ['ODOMETER'],
              },
            }),
          ],
        }),
      ),
    );
    renderWithProviders(<ContractsPage />, { route: '/contracts?status=RETURNED' });
    const jane = await screen.findByRole('link', { name: /Jane Smith/ });
    expect(within(jane).getByText(label('photosIncomplete'))).toBeInTheDocument();
    expect(within(jane).getByText(/14:30/)).toBeInTheDocument();
  });
});
