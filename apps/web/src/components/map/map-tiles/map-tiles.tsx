'use client';

import styles from './map-tiles.module.css';
import { useMapTiles } from './use-map-tiles';
import type { MapTile } from '~/lib/map/tile-layout';

export interface MapTilesProps {
  tiles: MapTile[];
}

/** The map's tiles on a canvas that fills its box; see `useMapTiles` for when they load. */
export function MapTiles({ tiles }: MapTilesProps) {
  const canvas = useMapTiles(tiles);
  return <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />;
}
