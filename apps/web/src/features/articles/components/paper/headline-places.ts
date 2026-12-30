import type { TitleSpot } from '~/lib/format/steady-fit';

/** The letters' spacing of a headline and the room between two words, in em (paper-tokens.module.css). */
export const HEADLINE_TRACKING_EM = {
  usual: -0.045,
  tight: -0.05,
  medium: -0.035,
  long: -0.025,
  plain: -0.015,
};
export const HEADLINE_SPACE_EM = 0.03;

/** A headline's drawn size and the column it stands in, in the drawing's pixels. */
export interface HeadlineSpot extends Omit<TitleSpot, 'tracking'> {
  /** Set with the letters nearer to each other, or as far apart as the font has them. */
  letters?: 'tight' | 'plain';
}

/**
 * Where a headline stands: on a phone, and on a wide sheet. More than one spot where one headline is
 * drawn in several, the one most guests see first. Size and column move together (`--paper-u`) on
 * phones up to 30rem and on wide sheets from 64rem, so a spot holds for those widths. Between them
 * the size shrinks back while the column grows, and no spot stands for those widths. The numbers are
 * those of the tokens and of the grids: the test compares them.
 */
export interface HeadlinePlace {
  phone: readonly HeadlineSpot[];
  wide: readonly HeadlineSpot[];
}

const at = (size: number, column: number, more: Partial<HeadlineSpot> = {}): HeadlineSpot => ({
  size,
  column,
  ...more,
});

/** What stands beside the lead story, which leaves it more or less of the row. */
export type LeadBeside = 'colour' | 'stories' | 'none';
const LEAD: Record<LeadBeside, { size: number; row: number }> = {
  colour: { size: 79, row: 744 },
  stories: { size: 90, row: 760 },
  none: { size: 90, row: 1200 },
};
/** The strip of paper round each line of it. */
const STRIP_EM = 0.4;

/** The lead story's headline; over a photo it leaves some of the photo free beside it. */
export function leadPlace(beside: LeadBeside, hasPhoto: boolean): HeadlinePlace {
  const { size, row } = LEAD[beside];
  const lead = (drawn: number, column: number, free: number, wordColumn: number) =>
    at(drawn, column - (hasPhoto ? free : 0), { inset: STRIP_EM, wordColumn });
  return { phone: [lead(40, 322, 10, 290)], wide: [lead(size, row, 60, 640)] };
}

/** Where a page of colour or a guide with its photo stands: beside the lead story, or in a row of its
 * own: alone, or as the wide or the narrow one of two. */
export type RowPlace = 'beside' | 'alone' | 'wide' | 'narrow';
const COLOUR: Record<RowPlace, { size: number; column: number; wordColumn: number }> = {
  beside: { size: 50, column: 408, wordColumn: 408 },
  alone: { size: 73, column: 1200, wordColumn: 420 },
  wide: { size: 73, column: 788, wordColumn: 420 },
  narrow: { size: 56, column: 332, wordColumn: 332 },
};
/** The only guide of its colour beside the lead story fills the page as a poster does. */
const LONE_SIZE = 78;
/** Beside the parked bike the first title has more room than those that reach down to its wheels. */
const PARKED = { first: 580, rest: 420 };
/** Without a bike the other guides of a wide page stand in two columns. */
const REST_GAP = 44;
const PHONE_BLOCK = 318;

/** The headlines on a page of colour: the newest guide's, then those of the others. */
export function colourPlace(
  place: RowPlace,
  {
    isRest,
    isParked,
    isLong,
    isLone,
  }: { isRest: boolean; isParked: boolean; isLong: boolean; isLone: boolean },
): HeadlinePlace {
  const { size, column, wordColumn } = COLOUR[place];
  if (!isRest) {
    const parked = isLong ? PARKED.rest : PARKED.first;
    return {
      phone: [at(40, PHONE_BLOCK, { letters: 'tight' })],
      wide: [
        at(isLone && place === 'beside' ? LONE_SIZE : size, isParked ? parked : column, {
          letters: 'tight',
          wordColumn,
        }),
      ],
    };
  }
  const isGrid = place === 'wide' || place === 'alone';
  const own = isGrid ? (column - REST_GAP) / 2 : column;
  return {
    phone: [at(24, PHONE_BLOCK)],
    wide: [at(27, isParked ? PARKED.rest : own, { wordColumn })],
  };
}

const STORY: Record<RowPlace, HeadlineSpot> = {
  beside: at(36, 396),
  alone: at(40, 1200, { wordColumn: 396 }),
  wide: at(40, 660, { wordColumn: 396 }),
  narrow: at(40, 496, { wordColumn: 396 }),
};
/** The headline of a guide with its photo above it. */
export const storyPlace = (place: RowPlace): HeadlinePlace => ({
  phone: [at(32, 322)],
  wide: [STORY[place]],
});

/** A guide in its topic's list. */
export function topicPlace(isFirst: boolean, hasPhoto: boolean): HeadlinePlace {
  const wordColumn = 552;
  if (isFirst) {
    return {
      phone: [at(40, 322, { letters: 'tight' })],
      wide: [at(91, hasPhoto ? 552 : 800, { letters: 'tight', wordColumn })],
    };
  }
  return {
    phone: [at(33, 322)],
    wide: [hasPhoto ? at(54, 732, { wordColumn }) : at(58, 800, { wordColumn })],
  };
}

/** The letters that are wider on a wide sheet, by their `data-place` (faq-letter.module.css). */
export const WIDE_LETTERS: readonly number[] = [0, 3];

/** A question on its letter: open, or folded and small in a long FAQ, where a guest may open it. */
export function questionPlace(
  letter: 'open' | 'opened' | 'folded',
  isWideLetter: boolean,
): HeadlinePlace {
  const open = {
    phone: at(29, 272),
    wide: at(40, isWideLetter ? 504 : 464, { wordColumn: 464 }),
  };
  const folded = { phone: at(22, 214), wide: at(29, 433, { wordColumn: 420 }) };
  if (letter === 'open') return { phone: [open.phone], wide: [open.wide] };
  const [first, then] = letter === 'opened' ? [open, folded] : [folded, open];
  return { phone: [first.phone, then.phone], wide: [first.wide, then.wide] };
}

/** The headlines that stand in one place only. */
export const HEADLINE_PLACES = {
  /** The name of a group of questions, and a heading among the words over them. */
  group: { phone: [at(40, 322)], wide: [at(58, 1200)] },
  groupIntro: { phone: [at(40, 322)], wide: [at(58, 680)] },
  slip: { phone: [at(40, 280)], wide: [at(60, 566, { wordColumn: 560 })] },
  /** The headings of a guide's text. */
  section: { phone: [at(34, 322)], wide: [at(48, 680)] },
  part: { phone: [at(25, 322)], wide: [at(32, 680)] },
  related: { phone: [at(34, 322)], wide: [at(48, 1200)] },
  topicFoot: {
    phone: [at(28, 322, { letters: 'plain' })],
    wide: [at(34, 570, { letters: 'plain' })],
  },
  /** The shop's advertisement: across the page, and in the column beside a guide. */
  ad: { phone: [at(33, 282, { letters: 'tight' })], wide: [at(45, 300, { letters: 'tight' })] },
  columnAd: { phone: [at(30, 278, { wordColumn: 246 })], wide: [at(31, 246)] },
} satisfies Record<string, HeadlinePlace>;
