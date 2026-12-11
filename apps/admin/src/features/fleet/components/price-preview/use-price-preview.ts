import {
  MINUTES_PER_DAY,
  rentalPrice,
  type RatePlan,
  type RentalPrice,
} from '@motorent/contracts/pricing';
import { useMemo } from 'react';

/** Sample rentals of the preview: each tier, and both sides of each cap. */
export const PREVIEW_DAYS = [1, 3, 7, 10, 20, 30] as const;

export type PreviewRow = RentalPrice;

export function previewRows(plan: RatePlan): PreviewRow[] {
  return PREVIEW_DAYS.map((days) => rentalPrice(plan, days * MINUTES_PER_DAY));
}

/** The preview table for the prices being typed, or null until all four are there. */
export function usePricePreview(plan: RatePlan | null): PreviewRow[] | null {
  return useMemo(() => (plan ? previewRows(plan) : null), [plan]);
}
