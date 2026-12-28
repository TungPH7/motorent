import { act, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import { renderWithIntl } from '~/testing/render';

const CENTER = { lat: 16.0544, lng: 108.2022 };

/** A page of its own: the first interaction is remembered for a window once it has come. */
async function show(locale: Locale = 'en') {
  const { MapView } = await import('./map-view');
  return renderWithIntl(<MapView center={CENTER} zoom={13} caption="Shop" />, { locale });
}

const interact = () =>
  act(async () => {
    window.dispatchEvent(new Event('scroll'));
    await Promise.resolve();
  });

describe('MapView', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('asks Google for nothing until the guest interacts', async () => {
    const { container } = await show();
    expect(container.querySelector('iframe')).toBeNull();
    await interact();
    expect(screen.getByTitle('Map')).toBeInTheDocument();
  });

  it("shows the point in Google's own map, in the page's language, as the reader nears it", async () => {
    await show('zh');
    await interact();
    const frame = screen.getByTitle('地图');
    expect(frame).toHaveAttribute(
      'src',
      'https://www.google.com/maps?q=16.0544,108.2022&z=13&hl=zh-Hans&output=embed',
    );
    expect(frame).toHaveAttribute('loading', 'lazy');
  });

  it('names the place and links to it in Google Maps, with or without the map', async () => {
    await show();
    expect(screen.getByRole('figure')).toHaveTextContent('Shop');
    const open = screen.getByRole('link', { name: 'Open in Google Maps' });
    expect(open).toHaveAttribute(
      'href',
      'https://www.google.com/maps/search/?api=1&query=16.0544,108.2022',
    );
    expect(open).toHaveAttribute('target', '_blank');
  });

  it('survives an interaction after it is gone', async () => {
    const { unmount } = await show();
    unmount();
    await interact();
    expect(screen.queryByTitle('Map')).toBeNull();
  });
});
