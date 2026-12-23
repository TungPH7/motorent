import { geoPointSchema, type GeoPoint } from '@motorent/contracts/geo';

const NUMBER = String.raw`-?\d+(?:\.\d+)?`;
const AT_FORM = new RegExp(`@(${NUMBER}),(${NUMBER})`);
const DATA_FORM = new RegExp(`!3d(${NUMBER})!4d(${NUMBER})`);
const PAIR_FORM = new RegExp(`^(${NUMBER})(?:\\s*,\\s*|\\s+)(${NUMBER})$`);

/**
 * Reads a point from what a person pastes: a Google Maps link (`@lat,lng` first, then
 * `!3dlat!4dlng`) or two decimal numbers, latitude first. It never swaps the two numbers; a
 * pair that is not a valid point gives null.
 */
export function parseCoordinates(text: string): GeoPoint | null {
  const input = text.trim();
  const match = AT_FORM.exec(input) ?? DATA_FORM.exec(input) ?? PAIR_FORM.exec(input);
  if (match === null) return null;
  const parsed = geoPointSchema.safeParse({ lat: Number(match[1]), lng: Number(match[2]) });
  return parsed.success ? parsed.data : null;
}
