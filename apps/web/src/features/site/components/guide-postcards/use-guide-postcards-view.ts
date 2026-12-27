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

/** A box a cover fills (object-fit: cover), in CSS pixels. */
interface Box {
  width: number;
  height: number;
}

/**
 * The shape of cover the images' sizes count on: a landscape photo, 3:2. A cover fills its box
 * by its height when the box is narrower than that, so it shows wider than the box.
 */
const COVER_RATIO = 3 / 2;
/** The front's photo drifts at this scale (--story-scale-front-drift). */
export const FRONT_DRIFT_SCALE = 1.08;
/** A wide card grows taller with its words, and its front with it: this much room for that. */
const FRONT_GROWTH = 1.1;
const ROOT_FONT_PX = 16;

/** The stamp's window, 5 units in from each edge of its 78 × 94 drawing, for a stamp this wide. */
const stampWindow = (stamp: number): Box => ({
  width: (stamp * 68) / 78,
  height: (stamp * 84) / 78,
});

/**
 * The boxes the covers fill, at their smallest (guide-postcards.module.css and its story tokens,
 * which guide-postcards.test.tsx holds them to): on a phone the front (the card's width less its
 * padding, by the front's height) and the stamp's window; on the wide board, at 1440 where one
 * board pixel is a CSS pixel, the large and a small card's front (its width, by the card's least
 * height less its padding) and stamp window.
 */
export const COVER_BOXES = {
  phone: { front: { width: 300 - 2 * 10, height: 186 }, stamp: stampWindow(52) },
  large: { front: { width: 379, height: 430 - 2 * 16 }, stamp: stampWindow(78) },
  small: { front: { width: 180, height: 236 - 2 * 12 }, stamp: stampWindow(58) },
} as const satisfies Record<string, { front: Box; stamp: Box }>;

/** The width a 3:2 cover shows at when it fills `box`, times `scale`, in rem, rounded up. */
function coverRem({ width, height }: Box, scale = 1): string {
  return `${Math.ceil((Math.max(width, height * COVER_RATIO) * scale) / ROOT_FONT_PX)}rem`;
}

/** The images' `sizes` for a card's place on the wide board: from 64rem its own, else a phone's. */
function sizesFor(wide: 'large' | 'small') {
  const { phone } = COVER_BOXES;
  const front = coverRem(COVER_BOXES[wide].front, FRONT_DRIFT_SCALE * FRONT_GROWTH);
  const stamp = coverRem(COVER_BOXES[wide].stamp);
  return {
    front: `(min-width: 64rem) ${front}, ${coverRem(phone.front, FRONT_DRIFT_SCALE)}`,
    stamp: `(min-width: 64rem) ${stamp}, ${coverRem(phone.stamp)}`,
  };
}

/**
 * The widths the covers show at (the browser picks the file from them): the first card is the
 * large one from 64rem, the others small ones.
 */
const POSTCARD_SIZES = { large: sizesFor('large'), small: sizesFor('small') } as const;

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
      sizes: index === 0 ? POSTCARD_SIZES.large : POSTCARD_SIZES.small,
      // The board tapes the first two to the journal.
      taped: index < 2,
    })),
  };
}
