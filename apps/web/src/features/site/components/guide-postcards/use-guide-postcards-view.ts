'use client';

import { useId } from 'react';
import { fittedSize, type TextFit } from '~/lib/format/text-fit';

/** A guide on a postcard, worked out on the server (use-guide-postcards). */
export interface GuidePostcard {
  /** The guide's page, after the language prefix. */
  href: string;
  title: string;
  description: string;
  /** The postmark's date: the day and short month it was published, in capitals. */
  date: string;
  /** Its cover (/photos/…) and size when known; null for a text postcard. */
  cover: { src: string; width: number | null; height: number | null } | null;
}

/** Frame 5's words and guides, worked out on the server (use-guide-postcards). */
export interface GuidePostcardsProps {
  title: string;
  /** The link to every guide of the language. */
  allGuides: string;
  /** The cue on each postcard, for the eye only: the title is the link. */
  readGuide: string;
  /** The city on the postmarks, in capitals. */
  place: string;
  /** The newest guides first, at least one. */
  cards: readonly GuidePostcard[];
}

/** The postmark's words inside its 200 × 100 box: the city round the ring, the date inside it. */
const POSTMARK_PLACE: TextFit = { size: 10, units: 11 };
const POSTMARK_DATE: TextFit = { size: 13, units: 7 };

/**
 * The widths of the front and of the stamp's window (guide-postcards.module.css): a phone's card;
 * from 64rem the large card (the first) or a small one. The fronts' photos drift at 108 %.
 */
const SIZES = {
  large: {
    front: '(min-width: 64rem) 26rem, 17.5rem',
    stamp: '(min-width: 64rem) 4.25rem, 2.875rem',
  },
  small: {
    front: '(min-width: 64rem) 12.5rem, 17.5rem',
    stamp: '(min-width: 64rem) 3.25rem, 2.875rem',
  },
} as const;

/**
 * What frame 5's view needs besides its props: its ids (the title, each postmark's arc), the
 * images' sizes for the card's place, and the font sizes that keep the postmark's words inside it.
 */
export function useGuidePostcardsView({ place, cards }: GuidePostcardsProps) {
  const id = useId();
  return {
    titleId: `${id}-title`,
    placeSize: fittedSize(place, POSTMARK_PLACE),
    postcards: cards.map((card, index) => ({
      ...card,
      arcId: `${id}-arc-${index}`,
      dateSize: fittedSize(card.date, POSTMARK_DATE),
      sizes: index === 0 ? SIZES.large : SIZES.small,
      // The board tapes the first two to the journal.
      taped: index < 2,
    })),
  };
}
