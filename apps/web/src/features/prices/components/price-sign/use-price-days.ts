'use client';

import { useEffect, useState } from 'react';
import { clampDays, PRICE_DAYS_START } from '~/lib/prices/price-days';

/** How long the visitor must have stopped before a screen reader is told the totals. */
const SPEAK_AFTER_MS = 400;

export interface PriceDays {
  days: number;
  /** The days before the last change, for the leaves to turn from. */
  from: number;
  /** Counts the changes. */
  turn: number;
  /** The days a screen reader is told about: `days`, once they have stood for 400 ms. */
  spokenDays: number;
  choose: (days: number) => void;
  step: (by: number) => void;
}

type Turn = Pick<PriceDays, 'days' | 'from' | 'turn'>;

/** Each change starts from the newest number, however fast they come. */
function turnTo(current: Turn, days: number): Turn {
  const next = clampDays(days);
  if (next === current.days) return current;
  return { days: next, from: current.days, turn: current.turn + 1 };
}

/** The number of days chosen on the price sign, four until the visitor picks another. */
export function usePriceDays(): PriceDays {
  const [state, setState] = useState<Turn>({
    days: PRICE_DAYS_START,
    from: PRICE_DAYS_START,
    turn: 0,
  });
  const [spokenDays, setSpokenDays] = useState(PRICE_DAYS_START);
  const { days } = state;

  useEffect(() => {
    if (days === spokenDays) return;
    const timer = setTimeout(() => setSpokenDays(days), SPEAK_AFTER_MS);
    return () => clearTimeout(timer);
  }, [days, spokenDays]);

  return {
    ...state,
    spokenDays,
    choose: (chosen) => setState((current) => turnTo(current, chosen)),
    step: (by) => setState((current) => turnTo(current, current.days + by)),
  };
}
