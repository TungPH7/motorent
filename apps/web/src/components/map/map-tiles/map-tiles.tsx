'use client';

import { useMapTiles } from './use-map-tiles';
import type { MapTile } from '~/lib/map/tile-layout';

export interface MapTilesProps {
  tiles: MapTile[];
  className?: string | undefined;
}

/** The map's tiles on a canvas, which the caller's class sizes; `useMapTiles` says when they load. */
export function MapTiles({ tiles, className }: MapTilesProps) {
  const canvas = useMapTiles(tiles);
  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
