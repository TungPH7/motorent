import { screen, within } from '@testing-library/react';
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
});
