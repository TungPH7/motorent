import { z } from 'zod';

/** A point on Earth. `z.number()` already refuses NaN and Infinity, and the ranges bound the rest. */
export const geoPointSchema = z.strictObject({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type GeoPoint = z.infer<typeof geoPointSchema>;

export const MAP_MIN_ZOOM = 3;
export const MAP_MAX_ZOOM = 18;

/** The zoom levels an editor offers for a map: a whole city, an area, a street. */
export const MAP_ZOOM_CHOICES = { CITY: 12, AREA: 14, STREET: 16 } as const;
export type MapZoomChoice = keyof typeof MAP_ZOOM_CHOICES;
