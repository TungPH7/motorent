import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import {
  apiUrl,
  customerFixture,
  holdFixture,
  signedInAs,
  staffUser,
} from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { HoldsPage } from './holds-page';

const label = (key: string, values?: Record<string, string>) => translateVi(`holds.${key}`, values);

function serve() {
  const asked: string[] = [];
  mswServer.use(
    signedInAs(staffUser),
    http.get(apiUrl('/holds'), ({ request }) => {
      const query = new URL(request.url).searchParams;
      asked.push(query.toString());
      if (query.get('status') === 'CANCELLED') {
        return HttpResponse.json({
          data: [holdFixture({ status: 'CANCELLED', cancelReason: 'Khách đổi lịch' })],
        });
      }
      return HttpResponse.json({
        data: [
          holdFixture({ overdue: true }),
          holdFixture({
            id: 'hold-2',
            customer: { ...holdFixture().customer, id: 'customer-2', fullName: 'Tom Baker' },
            delivery: {
              address: 'Khách sạn Biển Xanh',
              distanceMeters: 3_400,
              routedDistanceMeters: 3_400,
              estimateId: 'estimate-1',
            },
          }),
        ],
      });
    }),
    http.get(apiUrl('/customers/:id'), () =>
      HttpResponse.json({ ...customerFixture(), drivers: [], rentalCount: 0 }),
    ),
  );
  return asked;
}

describe('HoldsPage', () => {
  it('lists the bikes held, marking a missed pick-up and a delivery', async () => {
    serve();
    renderWithProviders(<HoldsPage />, { route: '/holds' });
    const jane = await screen.findByRole('link', { name: /Jane Smith/ });
    expect(jane).toHaveAttribute('href', '/holds/hold-1');
    expect(within(jane).getByText(label('overdue'))).toBeInTheDocument();
    expect(within(jane).getByText(/43B1-234\.56/)).toBeInTheDocument();
    expect(within(jane).queryByText(label('delivery'))).not.toBeInTheDocument();
    const tom = screen.getByRole('link', { name: /Tom Baker/ });
    expect(within(tom).getByText(label('delivery'))).toBeInTheDocument();
    expect(within(tom).queryByText(label('overdue'))).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: label('create') })).toHaveAttribute(
      'href',
      '/holds/new',
    );
  });

  it('shows the cancelled holds on their own tab', async () => {
    const asked = serve();
    renderWithProviders(<HoldsPage />, { route: '/holds' });
    await userEvent.click(await screen.findByRole('link', { name: label('tabs.CANCELLED') }));
    expect(await screen.findByText('Khách đổi lịch')).toBeInTheDocument();
    expect(asked).toContain('status=CANCELLED');
  });

  it("shows one guest's holds, with a filter that can be cleared", async () => {
    const asked = serve();
    renderWithProviders(<HoldsPage />, { route: '/holds?customerId=customer-1' });
    expect(
      await screen.findByText(label('filteredBy', { name: 'Jane Smith' })),
    ).toBeInTheDocument();
    expect(asked).toContain('status=HELD&customerId=customer-1');
    await userEvent.click(screen.getByRole('link', { name: label('clearFilter') }));
    await waitFor(() => expect(asked).toContain('status=HELD'));
    expect(screen.queryByText(label('filteredBy', { name: 'Jane Smith' }))).not.toBeInTheDocument();
  });
});
