import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OSM_COPYRIGHT_URL } from '~/config/map';
import { metersPerPixel } from '~/lib/map/tile-layout';
import { MapFigure } from './map-figure';

const CENTER = { lat: 16.0544, lng: 108.2022 };
const LABELS = { open: 'Open the map', attribution: '© Map makers' };
const STYLES = { tiles: 'my-tiles', range: 'my-range', caption: 'my-caption' };

describe('MapFigure', () => {
  // Rendered without next-intl's provider: the home story draws it on the client, where the
  // messages of the map are not sent.
  it('draws the given words, the pin and a range circle of path length 1', () => {
    const { container } = render(
      <MapFigure
        center={CENTER}
        zoom={13}
        circleMeters={2_000}
        caption="Around the shop"
        labels={LABELS}
        styles={STYLES}
      />,
    );
    expect(screen.getByRole('figure')).toHaveTextContent('Around the shop');
    expect(screen.getByRole('link', { name: LABELS.open })).toHaveAttribute(
      'href',
      'https://www.google.com/maps/search/?api=1&query=16.0544,108.2022',
    );
    expect(screen.getByRole('link', { name: LABELS.attribution })).toHaveAttribute(
      'href',
      OSM_COPYRIGHT_URL,
    );
    expect(container.querySelector('circle[data-role="pin"]')).toBeInTheDocument();
    const range = container.querySelector('circle[data-role="range"]');
    expect(Number(range?.getAttribute('r'))).toBeCloseTo(2_000 / metersPerPixel(CENTER.lat, 13), 3);
    // One unit all the way round: a stylesheet draws the circle by its dash offset, 1 to 0.
    expect(range).toHaveAttribute('pathLength', '1');
  });

  it("wears the caller's styles, part by part, and none of its own", () => {
    const { container } = render(
      <MapFigure
        center={CENTER}
        zoom={13}
        circleMeters={2_000}
        caption="Around the shop"
        labels={LABELS}
        styles={STYLES}
      />,
    );
    expect(container.querySelector('canvas')).toHaveClass('my-tiles', { exact: true });
    expect(container.querySelector('circle[data-role="range"]')).toHaveClass('my-range', {
      exact: true,
    });
    expect(container.querySelector('figcaption')).toHaveClass('my-caption', { exact: true });
    expect(container.querySelector('figure')).not.toHaveAttribute('class');
  });
});
