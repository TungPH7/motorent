import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { bikeModelFixture, siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { PricesPage } from './prices-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

describe('PricesPage', () => {
  it("explains the delivery fee with the shop's numbers", () => {
    renderWithIntl(
      <PricesPage
        site={siteFixture({ delivery: { freeDistanceMeters: 2_000, feePerKmVnd: 15_000 } })}
        models={[bikeModelFixture()]}
        locale="en"
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Prices' })).toBeInTheDocument();
    expect(screen.getByText(/free within 2 km/)).toHaveTextContent(/₫15,000 per km/);
  });

  it('explains the late return rule', () => {
    renderWithIntl(<PricesPage site={siteFixture()} models={[]} locale="en" />);
    expect(screen.getByText(/Less than an hour late is free/)).toBeInTheDocument();
  });

  it('leaves the delivery rule out until the shop has one', () => {
    renderWithIntl(
      <PricesPage
        site={siteFixture({ delivery: { freeDistanceMeters: 0, feePerKmVnd: 0 } })}
        models={[]}
        locale="en"
      />,
    );
    expect(screen.queryByRole('heading', { name: 'Delivery' })).not.toBeInTheDocument();
  });

  describe('delivery map', () => {
    const POINT = { lat: 16.0544, lng: 108.2022 };

    it('draws the free delivery zone', () => {
      renderWithIntl(
        <PricesPage
          site={siteFixture({
            mapPoint: POINT,
            delivery: { freeDistanceMeters: 2_000, feePerKmVnd: 15_000 },
          })}
          models={[]}
          locale="en"
        />,
      );
      const figure = screen.getByRole('figure');
      expect(figure.querySelector('circle[data-role="range"]')).toBeInTheDocument();
      expect(figure).toHaveTextContent(/2 km/);
    });

    it('has no map without a map point', () => {
      renderWithIntl(
        <PricesPage
          site={siteFixture({
            mapPoint: null,
            delivery: { freeDistanceMeters: 2_000, feePerKmVnd: 15_000 },
          })}
          models={[]}
          locale="en"
        />,
      );
      expect(screen.queryByRole('figure')).not.toBeInTheDocument();
    });

    it('has no map when delivery is paid from the first km', () => {
      renderWithIntl(
        <PricesPage
          site={siteFixture({
            mapPoint: POINT,
            delivery: { freeDistanceMeters: 0, feePerKmVnd: 15_000 },
          })}
          models={[]}
          locale="en"
        />,
      );
      expect(screen.queryByRole('figure')).not.toBeInTheDocument();
    });
  });
});
