import type { GeoPoint } from '@motorent/contracts/geo';
import type { ReactNode } from 'react';
import type { Locale } from '~/config/i18n';
import { mapsEmbedUrl, mapsPointUrl } from '~/lib/site/maps-link';
import { MapEmbed } from '../map-embed/map-embed';

/** The parts of the figure a stylesheet dresses. */
export type MapFigureStyles = Readonly<
  Partial<Record<'map' | 'frame' | 'embed' | 'caption', string | undefined>>
>;

export interface MapFigureProps {
  center: GeoPoint;
  zoom: number;
  /** The language of Google's own words on the map. */
  locale: Locale;
  caption: ReactNode;
  /** The words of its link to the place in Google Maps, and the name of the map's frame. */
  labels: { open: string; frame: string };
  /** The class of each part, from the caller's own stylesheet. */
  styles: MapFigureStyles;
}

/**
 * The map's figure: Google's map with its pin on the place, and a caption that links to it. Its
 * words and its styles are props, so it also draws in the home story: the messages are not there,
 * and a stylesheet shared with the other pages would split the home page's render-blocking ones
 * (check:stylesheets). The prices page draws it in its own styles too: its map fills a panel.
 * Everywhere else, use MapView.
 */
export function MapFigure({ center, zoom, locale, caption, labels, styles }: MapFigureProps) {
  return (
    <figure className={styles.map}>
      <div className={styles.frame}>
        <MapEmbed
          src={mapsEmbedUrl(center, zoom, locale)}
          title={labels.frame}
          className={styles.embed}
        />
      </div>
      <figcaption className={styles.caption}>
        <span>{caption}</span>
        <a href={mapsPointUrl(center)} target="_blank" rel="noopener">
          {labels.open}
        </a>
      </figcaption>
    </figure>
  );
}
