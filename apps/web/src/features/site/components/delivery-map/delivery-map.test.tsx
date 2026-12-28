import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { locales } from '~/config/i18n';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { DeliveryMap } from './delivery-map';

describe('DeliveryMap', () => {
  it('shows the shop on a map and says how far delivery is free', () => {
    renderWithIntl(<DeliveryMap point={{ lat: 16.0544, lng: 108.2022 }} freeKm={2} />);
    expect(screen.getByRole('figure')).toHaveTextContent(
      'Delivery is free within 2 km of the shop, measured by road.',
    );
  });

  it('gives the distance in every language', () => {
    for (const locale of locales) {
      expect(MESSAGES[locale].prices.deliveryMap, locale).toContain('{freeKm, number}');
    }
  });
});
