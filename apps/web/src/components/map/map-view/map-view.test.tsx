import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OSM_COPYRIGHT_URL } from '~/config/map';
import { metersPerPixel } from '~/lib/map/tile-layout';
import { renderWithIntl } from '~/testing/render';
import { MapView } from './map-view';

const CENTER = { lat: 16.0544, lng: 108.2022 };

describe('MapView', () => {
  it('draws a circle of the right radius when it is given a distance', () => {
    const { container } = renderWithIntl(
      <MapView center={CENTER} zoom={13} circleMeters={2000} caption="Shop" />,
    );
    const circle = container.querySelector('svg circle[data-role="range"]');
    const expected = 2000 / metersPerPixel(CENTER.lat, 13);
    expect(Number(circle?.getAttribute('r'))).toBeCloseTo(expected, 3);
  });

  it('draws no circle without a distance, but still the pin', () => {
    const { container } = renderWithIntl(<MapView center={CENTER} zoom={13} caption="Shop" />);
    expect(container.querySelector('circle[data-role="range"]')).toBeNull();
    expect(container.querySelector('circle[data-role="pin"]')).not.toBeNull();
    expect(container.querySelector('svg')).toHaveAttribute('viewBox', '0 0 640 400');
  });

  it('names the place and links to Google Maps and to the map data licence', () => {
    renderWithIntl(<MapView center={CENTER} zoom={13} caption="Shop" />);
    expect(screen.getByText('Shop')).toBeInTheDocument();
    const open = screen.getByRole('link', { name: 'Open in Google Maps' });
    expect(open).toHaveAttribute(
      'href',
      'https://www.google.com/maps/search/?api=1&query=16.0544,108.2022',
    );
    expect(open).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('link', { name: '© OpenStreetMap contributors' })).toHaveAttribute(
      'href',
      OSM_COPYRIGHT_URL,
    );
  });

  it('hides the picture itself from assistive technology', () => {
    const { container } = renderWithIntl(<MapView center={CENTER} zoom={13} caption="Shop" />);
    expect(container.querySelector('figure > [aria-hidden="true"]')).not.toBeNull();
  });
});
