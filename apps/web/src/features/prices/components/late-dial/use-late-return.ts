'use client';

import { writeDays } from '~/lib/prices/day-text';
import { dialShape } from '~/lib/prices/dial-shape';
import { priceTier } from '~/lib/prices/price-tier';
import { useChosenDays } from '../price-days/price-days-provider';
import type { LateDialView } from './late-view';

/** The dial for the days chosen on the sign; null when there is none to show for them. */
export function useLateReturn(dial: LateDialView | null) {
  const { days } = useChosenDays();
  const tier = dial?.tiers[priceTier(days)];
  if (!dial || !tier) return null;
  const { shopName, place, art, oneDay } = dial;
  return {
    ...tier,
    shape: dialShape(tier.paidUntilHour),
    shopName,
    place,
    art,
    oneDay,
    intro: writeDays(dial.intro, days),
    example: writeDays(tier.example, days),
  };
}
