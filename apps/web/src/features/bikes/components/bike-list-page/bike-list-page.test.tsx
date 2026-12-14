import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { bikeModelFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { BikeListPage } from './bike-list-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const NOW = new Date('2026-12-13T06:00:00Z');

describe('BikeListPage', () => {
  it('lists every model as a card under the page heading', () => {
    renderWithIntl(
      <BikeListPage
        models={[
          bikeModelFixture(),
          bikeModelFixture({ slug: 'vinfast-evo', name: 'VinFast Evo' }),
        ]}
        locale="en"
        rates={null}
        now={NOW}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Our bikes' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Honda Lead',
      'VinFast Evo',
    ]);
  });

  it('shows a friendly empty state when there are no bikes', () => {
    renderWithIntl(<BikeListPage models={[]} locale="en" rates={null} now={NOW} />);
    expect(screen.getByText(/No bikes to show right now/)).toBeInTheDocument();
  });
});
