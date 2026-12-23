import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { DeliveryMap } from './delivery-map';

describe('DeliveryMap', () => {
  it('draws the free zone around the shop and says how far it reaches', () => {
    const { container } = renderWithIntl(
      <DeliveryMap point={{ lat: 16.0544, lng: 108.2022 }} freeDistanceMeters={2_000} freeKm={2} />,
    );
    expect(container.querySelector('circle[data-role="range"]')).toBeInTheDocument();
    expect(screen.getByText(/The circle marks 2 km around the shop/)).toBeInTheDocument();
  });
});
