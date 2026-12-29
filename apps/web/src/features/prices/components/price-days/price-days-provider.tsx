'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { usePriceDays, type PriceDays } from './use-price-days';

const PriceDaysContext = createContext<PriceDays | null>(null);

/** Keeps the number of days chosen on the sign for the whole prices page. */
export function PriceDaysProvider({ children }: { children: ReactNode }) {
  return <PriceDaysContext value={usePriceDays()}>{children}</PriceDaysContext>;
}

/**
 * The days chosen on the sign, and how to choose others: for any client component of the prices
 * page. Four days in the server's HTML and until the visitor picks.
 */
export function useChosenDays(): PriceDays {
  const days = useContext(PriceDaysContext);
  if (days === null) throw new Error('useChosenDays needs a PriceDaysProvider above it.');
  return days;
}
