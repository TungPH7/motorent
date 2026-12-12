import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiUrl, contractFixture, signedInAs, staffUser } from '~/testing/msw/handlers';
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
});
