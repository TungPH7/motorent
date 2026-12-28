import type { GeoPoint } from '@motorent/contracts/geo';
import { MAP_PIN_RADIUS_PX, MAP_VIEW, OSM_COPYRIGHT_URL } from '~/config/map';
import { mapsPointUrl } from '~/lib/site/maps-link';
import { metersPerPixel, tileLayout } from '~/lib/map/tile-layout';
import { MapTiles } from '../map-tiles/map-tiles';

/** The parts of the figure a stylesheet dresses. */
export type MapFigureStyles = Readonly<
  Partial<
    Record<
      'map' | 'frame' | 'tiles' | 'overlay' | 'range' | 'pin' | 'caption' | 'credit',
      string | undefined
    >
  >
>;

export interface MapFigureProps {
  center: GeoPoint;
  zoom: number;
  /** Draws a circle of this radius around the centre. */
  circleMeters?: number;
  caption: string;
  /** The words of its links: the place in Google Maps, and the credit OpenStreetMap asks for. */
  labels: { open: string; attribution: string };
  /** The class of each part, from the caller's own stylesheet. */
  styles: MapFigureStyles;
}

/**
 * The map's figure: OpenStreetMap tiles, a pin, an optional circle, and the credit line. Its words
 * and its styles are props, so it also draws in the home story: the messages are not there, and a
 * stylesheet shared with the other pages would split the home page's render-blocking ones
 * (check:stylesheets). Everywhere else, use MapView. The circle is one unit long all the way
 * round, so a stylesheet can draw it by its dash offset.
 */
export function MapFigure({ center, zoom, circleMeters, caption, labels, styles }: MapFigureProps) {
  const x = MAP_VIEW.width / 2;
  const y = MAP_VIEW.height / 2;
  return (
    <figure className={styles.map}>
      <div className={styles.frame} aria-hidden="true">
        <MapTiles tiles={tileLayout(center, zoom)} className={styles.tiles} />
        <svg
          className={styles.overlay}
          viewBox={`0 0 ${MAP_VIEW.width} ${MAP_VIEW.height}`}
          focusable="false"
        >
          {circleMeters !== undefined && (
            <circle
              data-role="range"
              className={styles.range}
              cx={x}
              cy={y}
              r={circleMeters / metersPerPixel(center.lat, zoom)}
              pathLength={1}
            />
          )}
          <circle data-role="pin" className={styles.pin} cx={x} cy={y} r={MAP_PIN_RADIUS_PX} />
        </svg>
      </div>
      <figcaption className={styles.caption}>
        <span>{caption}</span>
        <a href={mapsPointUrl(center)} target="_blank" rel="noopener">
          {labels.open}
        </a>
        <a className={styles.credit} href={OSM_COPYRIGHT_URL} target="_blank" rel="noopener">
          {labels.attribution}
        </a>
      </figcaption>
    </figure>
  );
}
