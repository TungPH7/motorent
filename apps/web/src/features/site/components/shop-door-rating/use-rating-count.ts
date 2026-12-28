'use client';

import { useEffect, useState } from 'react';
import type { Reveal } from '~/lib/browser/use-first-view';
import { formatScore } from '~/lib/format/google-rating';

/** How long the score counts up, as long as its stars fill (--story-duration-count). */
export const RATING_COUNT_MS = 900;

/** Fast first, then slower into the score, about as the stars' --ease-out. */
const easeOut = (progress: number) => 1 - (1 - progress) ** 3;
/** One decimal, as the score shows: a frame that would show the same number renders nothing. */
const toOneDecimal = (value: number) => Math.round(value * 10) / 10;

export interface RatingCount {
  /** The final score. */
  stars: number;
  languageTag: string;
  reveal: Reveal;
}

/**
 * The score as it shows, always with one decimal in the language's digits: the final one while
 * `still`, 0 while `armed`, and once `seen` counted up from 0 over RATING_COUNT_MS, one time.
 * `final` is where the count ends, whose room it keeps from the start; `counting` until then.
 */
export function useRatingCount({ stars, languageTag, reveal }: RatingCount): {
  shown: string;
  final: string;
  counting: boolean;
} {
  const [counted, setCounted] = useState(0);

  useEffect(() => {
    if (reveal !== 'seen') return;
    let start: number | undefined;
    let frame = requestAnimationFrame(function count(now) {
      start ??= now;
      const progress = Math.min(1, (now - start) / RATING_COUNT_MS);
      setCounted(toOneDecimal(stars * easeOut(progress)));
      if (progress < 1) frame = requestAnimationFrame(count);
    });
    return () => cancelAnimationFrame(frame);
  }, [reveal, stars]);

  const shown = formatScore({ still: stars, armed: 0, seen: counted }[reveal], languageTag);
  const final = formatScore(stars, languageTag);
  return { shown, final, counting: shown !== final };
}
