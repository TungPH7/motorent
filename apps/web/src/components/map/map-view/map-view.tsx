import type { GeoPoint } from '@motorent/contracts/geo';
import { useTranslations } from 'next-intl';
import { MAP_PIN_RADIUS_PX, MAP_VIEW, OSM_COPYRIGHT_URL } from '~/config/map';
import { mapsPointUrl } from '~/lib/site/maps-link';
import { metersPerPixel, tileLayout } from '~/lib/map/tile-layout';
import { MapTiles } from '../map-tiles/map-tiles';
import styles from './map-view.module.css';

export interface MapViewProps {
  center: GeoPoint;
  zoom: number;
  /** Draws a circle of this radius around the centre. */
  circleMeters?: number;
  caption: string;
}

/** A map of a place: OpenStreetMap tiles, a pin, an optional circle, and the credit line. */
export function MapView({ center, zoom, circleMeters, caption }: MapViewProps) {
  const t = useTranslations('map');
  const x = MAP_VIEW.width / 2;
  const y = MAP_VIEW.height / 2;
  return (
    <figure className={styles.map}>
      <div className={styles.frame} aria-hidden="true">
        <MapTiles tiles={tileLayout(center, zoom)} />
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
            />
          )}
          <circle data-role="pin" className={styles.pin} cx={x} cy={y} r={MAP_PIN_RADIUS_PX} />
        </svg>
      </div>
      <figcaption className={styles.caption}>
        <span>{caption}</span>
        <a href={mapsPointUrl(center)} target="_blank" rel="noopener">
          {t('open')}
        </a>
        <a className={styles.credit} href={OSM_COPYRIGHT_URL} target="_blank" rel="noopener">
          {t('attribution')}
        </a>
      </figcaption>
    </figure>
  );
}
