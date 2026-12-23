import type { GeoPoint } from '@motorent/contracts/geo';

/** A point the way Google Maps copies it, and `parseCoordinates` reads it back: "lat, lng". */
export function formatCoordinates(point: GeoPoint): string {
  return `${point.lat}, ${point.lng}`;
}
