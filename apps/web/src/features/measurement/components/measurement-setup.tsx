'use client';

import type { PublicMeasurement } from '@motorent/contracts/public-site';
import { useMeasurement } from './use-measurement';

/** Draws nothing: it only sets the tag up (see `useMeasurement`). */
export function MeasurementSetup({ ids }: { ids: PublicMeasurement }) {
  useMeasurement(ids);
  return null;
}
