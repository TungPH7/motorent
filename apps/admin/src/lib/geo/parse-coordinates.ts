import { geoPointSchema, type GeoPoint } from '@motorent/contracts/geo';

const NUMBER = String.raw`-?(?:\d+(?:\.\d*)?|\.\d+)`;

/** In the order they are tried: the first one that gives a valid point wins. */
const MATCHERS = [
  // The place itself; `@` is only where the map is centred, which can sit away from the place.
  new RegExp(`!3d(${NUMBER})!4d(${NUMBER})`),
  new RegExp(`@(${NUMBER}),(${NUMBER})`),
  new RegExp(`^(${NUMBER})(?:\\s*,\\s*|\\s+)(${NUMBER})$`),
];

/**
 * Reads a point from what a person pastes: a Google Maps link (`!3dlat!4dlng`, the place, first,
 * then `@lat,lng`, the map's centre) or two decimal numbers, latitude first. It never swaps the two numbers; a
 * form that is not a valid point is skipped for the next one, and none valid gives null.
 */
export function parseCoordinates(text: string): GeoPoint | null {
  const input = text.trim();
  for (const matcher of MATCHERS) {
    const match = matcher.exec(input);
    if (match === null) continue;
    const parsed = geoPointSchema.safeParse({ lat: Number(match[1]), lng: Number(match[2]) });
    if (parsed.success) return parsed.data;
  }
  return null;
}
