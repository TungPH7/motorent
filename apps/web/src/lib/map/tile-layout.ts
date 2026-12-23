import { MAP_MAX_ZOOM, MAP_MIN_ZOOM, type GeoPoint } from '@motorent/contracts/geo';
import {
  EARTH_CIRCUMFERENCE_M,
  MAP_CIRCLE_MAX_RADIUS_PX,
  MAP_MAX_LATITUDE,
  MAP_VIEW,
  OSM_TILE_URL,
  TILE_EDGE_EPSILON,
  TILE_SIZE,
} from '~/config/map';

export interface MapTile {
  key: string;
  url: string;
  /** From the view's top left corner; may be negative. */
  left: number;
  top: number;
}

const worldSize = (zoom: number) => TILE_SIZE * 2 ** zoom;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** A point's pixel on the whole world's picture at `zoom` (Web Mercator). */
export function projectToPixels(point: GeoPoint, zoom: number): { x: number; y: number } {
  const size = worldSize(zoom);
  const phi = toRadians(Math.max(-MAP_MAX_LATITUDE, Math.min(MAP_MAX_LATITUDE, point.lat)));
  return {
    x: ((point.lng + 180) / 360) * size,
    y: ((1 - Math.log(Math.tan(phi) + 1 / Math.cos(phi)) / Math.PI) / 2) * size,
  };
}

/** The ground a pixel covers at `lat` and `zoom`. */
export function metersPerPixel(lat: number, zoom: number): number {
  return (EARTH_CIRCUMFERENCE_M * Math.cos(toRadians(lat))) / worldSize(zoom);
}

/** The deepest zoom at which a circle of `radiusMeters` still fits within `maxRadiusPx`. */
export function zoomForRadius(
  lat: number,
  radiusMeters: number,
  maxRadiusPx = MAP_CIRCLE_MAX_RADIUS_PX,
): number {
  for (let zoom = MAP_MAX_ZOOM; zoom > MAP_MIN_ZOOM; zoom -= 1) {
    if (radiusMeters / metersPerPixel(lat, zoom) <= maxRadiusPx) return zoom;
  }
  return MAP_MIN_ZOOM;
}

/** Every tile that covers the view centred on `center`, row by row. */
export function tileLayout(center: GeoPoint, zoom: number): MapTile[] {
  const count = 2 ** zoom;
  const { x, y } = projectToPixels(center, zoom);
  const originX = x - MAP_VIEW.width / 2;
  const originY = y - MAP_VIEW.height / 2;
  const firstColumn = Math.floor(originX / TILE_SIZE);
  const lastColumn = Math.floor((originX + MAP_VIEW.width - TILE_EDGE_EPSILON) / TILE_SIZE);
  const firstRow = Math.floor(originY / TILE_SIZE);
  const lastRow = Math.floor((originY + MAP_VIEW.height - TILE_EDGE_EPSILON) / TILE_SIZE);

  const tiles: MapTile[] = [];
  for (let row = firstRow; row <= lastRow; row += 1) {
    if (row < 0 || row >= count) continue;
    for (let column = firstColumn; column <= lastColumn; column += 1) {
      const wrapped = ((column % count) + count) % count;
      const key = `${zoom}/${wrapped}/${row}`;
      tiles.push({
        key,
        url: OSM_TILE_URL.replace('{z}', String(zoom))
          .replace('{x}', String(wrapped))
          .replace('{y}', String(row)),
        left: column * TILE_SIZE - originX,
        top: row * TILE_SIZE - originY,
      });
    }
  }
  return tiles;
}
