import type { UnitView } from './unit-view';

/**
 * The one shown first: the first free one with a photo, else the first free one, else the first.
 * 0 for an empty list too: callers check that there are bikes. Alone in its file, which imports
 * types only: unit-view.ts reads the server's settings, and client components choose a bike too.
 */
export function firstUnit(units: readonly Pick<UnitView, 'gone' | 'photo'>[]): number {
  const withPhoto = units.findIndex(({ gone, photo }) => !gone && photo !== null);
  if (withPhoto !== -1) return withPhoto;
  return Math.max(
    0,
    units.findIndex(({ gone }) => !gone),
  );
}
