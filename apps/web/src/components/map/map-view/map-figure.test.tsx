import { render, screen } from '@testing-library/react';
import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { MapFigure } from './map-figure';

const LABELS = { open: 'Open the map', frame: 'The map' };
const STYLES = { embed: 'my-embed', caption: 'my-caption' };

describe('MapFigure', () => {
  // Rendered without next-intl's provider: the home story draws it on the client, where the
  // messages of the map are not sent.
  it("draws the given words in the caller's styles, part by part, and none of its own", async () => {
    render(
      <MapFigure
        center={{ lat: 16.0544, lng: 108.2022 }}
        zoom={13}
        locale="en"
        caption="The shop"
        labels={LABELS}
        styles={STYLES}
      />,
    );
    await act(async () => {
      window.dispatchEvent(new Event('scroll'));
      await Promise.resolve();
    });
    expect(screen.getByTitle(LABELS.frame)).toHaveClass('my-embed', { exact: true });
    expect(screen.getByRole('link', { name: LABELS.open })).toBeInTheDocument();
    const caption = screen.getByText('The shop').parentElement;
    expect(caption).toHaveClass('my-caption', { exact: true });
    expect(screen.getByRole('figure')).not.toHaveAttribute('class');
  });
});
