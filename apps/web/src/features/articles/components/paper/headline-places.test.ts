// @vitest-environment node
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { blocks, readCss, without } from '~/testing/css-blocks';
import { HEADLINE_LENGTH_FIT } from './headline-length';
import {
  colourPlace,
  HEADLINE_PLACES,
  HEADLINE_SPACE_EM,
  HEADLINE_TRACKING_EM,
  leadPlace,
  questionPlace,
  storyPlace,
  topicPlace,
  WIDE_LETTERS,
  type HeadlinePlace,
} from './headline-places';

const WIDE = '@media (min-width: 64rem)';
/** The sheet's room for words in the drawings: a phone's, and a wide sheet's. */
const SHEET = { phone: 322, wide: 1200 };
/** Its margin on a wide sheet, which does not follow its width. */
const SIDE = 48;

/** The tokens of a page: `phone('x')` and `wide('x')` give the first number of `--x`, or another. */
function tokensOf(path: string) {
  const css = readCss(join(import.meta.dirname, path));
  const numbers = (text: string, token: string) => {
    const [, value = ''] = new RegExp(`--${token}:([^;]+);`).exec(text) ?? [];
    return [...value.matchAll(/(?<![\w.])-?\d+(?:\.\d+)?/g)].map(([number]) => Number(number));
  };
  const reader =
    (text: string) =>
    (token: string, index = 0) => {
      const found = numbers(text, token)[index];
      if (found === undefined) throw new Error(`No number ${index} in --${token} of ${path}`);
      return found;
    };
  return { phone: reader(without(css, WIDE)), wide: reader(blocks(css, WIDE).join('\n')) };
}
const paper = tokensOf('paper-tokens.module.css');
const front = tokensOf('../front-page/front-tokens.module.css');
const topic = tokensOf('../topic-page/topic-tokens.module.css');
const faq = tokensOf('../faq-letters/faq-tokens.module.css');
const guide = tokensOf('../guide-page/guide-tokens.module.css');

/** The size and the column of the one spot on each kind of page. */
const drawn = ({ phone, wide }: HeadlinePlace) =>
  [...phone, ...wide].map(({ size, column }) => [size, column]);
const words = ({ phone, wide }: HeadlinePlace) =>
  [...phone, ...wide].map(({ column, wordColumn = column }) => wordColumn);

describe('the type of a headline', () => {
  it('is that of the tokens', () => {
    expect(HEADLINE_TRACKING_EM).toEqual({
      usual: paper.phone('paper-tracking'),
      tight: paper.phone('paper-tracking-tight'),
      medium: paper.phone('paper-tracking-medium'),
      long: paper.phone('paper-tracking-long'),
      plain: paper.phone('paper-tracking-plain'),
    });
    expect(HEADLINE_SPACE_EM).toBe(paper.phone('paper-word-space'));
    expect(HEADLINE_LENGTH_FIT).toEqual({
      medium: paper.phone('paper-fit-medium'),
      long: paper.phone('paper-fit-long'),
    });
  });
});

describe('the places of the front page', () => {
  const free = [front.phone('front-lead-room'), front.wide('front-lead-room')] as const;

  it('are the lead’s size and what the photo beside its words leaves of its row', () => {
    const rows = {
      colour: [front.wide('front-lead-size'), front.wide('front-columns-colour')],
      stories: [front.wide('front-lead-size-large'), front.wide('front-columns-stories')],
      none: [front.wide('front-lead-size-large'), SHEET.wide],
    } as const;
    for (const beside of ['colour', 'stories', 'none'] as const) {
      const [size, row] = rows[beside];
      const phone = front.phone('front-lead-size');
      expect(drawn(leadPlace(beside, true))).toEqual([
        [phone, SHEET.phone - free[0]],
        [size, row - free[1]],
      ]);
      expect(drawn(leadPlace(beside, false))).toEqual([
        [phone, SHEET.phone],
        [size, row],
      ]);
      expect(words(leadPlace(beside, true))).toEqual([
        front.phone('front-lead-column'),
        front.wide('front-lead-column'),
      ]);
      const [spot] = leadPlace(beside, true).phone;
      expect(spot?.inset).toBe(2 * front.phone('front-strip', 1));
    }
  });

  const alone = { isRest: false, isParked: false, isLong: false, isLone: false };
  /** The two pages of a row reach the edges of the sheet. */
  const wideBlock = front.wide('front-columns-pair') + SIDE;
  const narrowBlock = SHEET.wide + 2 * SIDE - wideBlock;

  it('are the pages of colour, less their pads', () => {
    const phone = [front.phone('front-block-size'), front.phone('front-block-column')];
    const wideColumn = wideBlock - SIDE - front.wide('front-block-pad-wide', 1);
    expect(drawn(colourPlace('beside', alone))).toEqual([
      phone,
      [front.wide('front-block-size'), front.wide('front-block-column')],
    ]);
    expect(drawn(colourPlace('wide', alone))).toEqual([
      phone,
      [front.wide('front-block-size-wide'), wideColumn],
    ]);
    expect(drawn(colourPlace('narrow', alone))).toEqual([
      phone,
      [front.wide('front-block-size-narrow'), front.wide('front-block-column-narrow')],
    ]);
    const pads =
      SIDE - front.wide('front-block-pad-narrow', 1) + front.wide('front-block-pad-narrow', 3);
    expect(narrowBlock - pads).toBe(front.wide('front-block-column-narrow'));
    expect(drawn(colourPlace('alone', alone))[1]).toEqual([
      front.wide('front-block-size-wide'),
      SHEET.wide,
    ]);
  });

  it('are a poster for the only guide of its colour, beside the lead alone', () => {
    const lone = { ...alone, isLone: true };
    expect(drawn(colourPlace('beside', lone))).toEqual([
      drawn(colourPlace('beside', alone))[0],
      [front.wide('front-block-size-lone'), front.wide('front-block-column')],
    ]);
    for (const place of ['wide', 'narrow', 'alone'] as const) {
      expect(colourPlace(place, lone)).toEqual(colourPlace(place, alone));
    }
  });

  it('are what the parked bike leaves', () => {
    const parked = { ...alone, isParked: true };
    const first = front.wide('front-block-title-max');
    const rest = front.wide('front-rest-max');
    expect(colourPlace('wide', parked).wide[0]?.column).toBe(first);
    expect(colourPlace('wide', { ...parked, isLong: true }).wide[0]?.column).toBe(rest);
    expect(colourPlace('wide', { ...parked, isRest: true }).wide[0]?.column).toBe(rest);
  });

  it('are the smaller guides of a page, side by side on a wide one', () => {
    const rest = { ...alone, isRest: true };
    const sizes = [front.phone('front-rest-size'), front.wide('front-rest-size')];
    for (const place of ['beside', 'wide', 'alone', 'narrow'] as const) {
      const all = drawn(colourPlace(place, rest));
      expect(all.map(([size]) => size)).toEqual(sizes);
      const [, [, whole = 0] = []] = drawn(colourPlace(place, alone));
      const isGrid = place === 'wide' || place === 'alone';
      expect(all[1]?.[1]).toBe(isGrid ? (whole - front.wide('front-gap')) / 2 : whole);
    }
  });

  it('are the guides under their photos', () => {
    const phone = [paper.phone('paper-story-size'), paper.phone('paper-story-column')];
    const size = paper.wide('paper-story-size');
    expect(drawn(storyPlace('beside'))).toEqual([
      phone,
      [front.wide('front-story-size-beside'), front.wide('front-columns-stories', 1)],
    ]);
    expect(drawn(storyPlace('alone'))).toEqual([phone, [size, SHEET.wide]]);
    expect(drawn(storyPlace('wide'))).toEqual([
      phone,
      [size, front.wide('front-columns-narrow-wide', 1)],
    ]);
    expect(drawn(storyPlace('narrow'))).toEqual([
      phone,
      [size, front.wide('front-columns-narrow-wide')],
    ]);
    // At the foot of a guide they stand in the same columns.
    expect(guide.wide('guide-more-columns')).toBe(front.wide('front-columns-narrow-wide'));
    expect(guide.wide('guide-more-columns', 1)).toBe(front.wide('front-columns-narrow-wide', 1));
  });
});

describe('the places of a topic', () => {
  it('are its rows, with a photo beside the words and without', () => {
    const phone = topic.phone('topic-guide-column');
    const plain = topic.wide('topic-guide-max');
    expect(plain).toBeLessThanOrEqual(topic.wide('topic-columns-plain'));
    expect(drawn(topicPlace(true, true))).toEqual([
      [topic.phone('topic-guide-first'), phone],
      [topic.wide('topic-guide-first'), topic.wide('topic-columns-first')],
    ]);
    expect(drawn(topicPlace(true, false))[1]).toEqual([topic.wide('topic-guide-first'), plain]);
    expect(drawn(topicPlace(false, true))).toEqual([
      [topic.phone('topic-guide-next'), phone],
      [topic.wide('topic-guide-next-photo'), topic.wide('topic-columns-next')],
    ]);
    expect(drawn(topicPlace(false, false))[1]).toEqual([topic.wide('topic-guide-next'), plain]);
    expect(words(topicPlace(false, false))[1]).toBe(topic.wide('topic-guide-column'));
  });

  it('are the two halves of its foot, whose letters the drawing does not narrow', () => {
    const { phone, wide } = HEADLINE_PLACES.topicFoot;
    expect([...phone, ...wide].map(({ letters }) => letters)).toEqual(['plain', 'plain']);
    expect(drawn(HEADLINE_PLACES.topicFoot)).toEqual([
      [topic.phone('topic-foot-size'), SHEET.phone],
      [topic.wide('topic-foot-size'), (SHEET.wide - topic.wide('topic-foot-gap')) / 2],
    ]);
  });
});

describe('the places of the FAQ', () => {
  /** What the edge and the pads leave of an open letter; the pads are the 2nd and the 4th, or both. */
  const phoneOpen = SHEET.phone - 2 * faq.phone('faq-edge') - 2 * faq.phone('faq-letter-pad', 1);
  const wideRoom = 2 * faq.wide('faq-edge') + 2 * faq.wide('faq-letter-pad', 1);

  it('are an open letter less its edge and its pads', () => {
    expect(phoneOpen).toBe(faq.phone('faq-question-column'));
    expect(drawn(questionPlace('open', false))).toEqual([
      [faq.phone('faq-question-size'), phoneOpen],
      [faq.wide('faq-question-size'), faq.wide('faq-column') - wideRoom],
    ]);
    expect(questionPlace('open', true).wide[0]?.column).toBe(
      faq.wide('faq-column-wide') - wideRoom,
    );
    expect(faq.wide('faq-column') - wideRoom).toBe(faq.wide('faq-question-column'));
  });

  it('are wider for the letters the stylesheet makes wider', () => {
    const path = join(import.meta.dirname, '../faq-letters/faq-letter.module.css');
    const css = readCss(path).replaceAll('\r\n', '\n');
    const wide = WIDE_LETTERS.map((place) => `[data-place='${place}']`).join(', ');
    expect(css).toContain(`.letter:is(${wide}) {\n    --faq-column: var(--faq-column-wide)`);
  });

  it('are a folded letter less its edge, its pads, its stamp and the gap before it', () => {
    const gap = faq.phone('faq-fold-gap');
    const phone =
      SHEET.phone -
      2 * faq.phone('faq-fold-edge') -
      faq.phone('faq-fold-pad', 1) -
      faq.phone('faq-fold-pad', 3) -
      gap -
      faq.phone('faq-fold-stamp');
    const letter = (SHEET.wide - 30) / 2;
    const wide =
      letter -
      2 * faq.wide('faq-fold-edge') -
      faq.wide('faq-fold-pad', 1) -
      faq.wide('faq-fold-pad', 3) -
      gap -
      faq.wide('faq-fold-stamp');
    expect(phone).toBe(faq.phone('faq-fold-column'));
    const { phone: phones, wide: sheets } = questionPlace('folded', false);
    expect([phones[0]?.size, phones[0]?.column]).toEqual([faq.phone('faq-fold-size'), phone]);
    expect([sheets[0]?.size, sheets[0]?.column]).toEqual([faq.wide('faq-fold-size'), wide]);
  });

  it('are both for a letter that opens and folds, the one it starts as first', () => {
    const folded = questionPlace('folded', true);
    const opened = questionPlace('opened', true);
    expect(folded.phone).toHaveLength(2);
    expect(opened.phone).toEqual([...folded.phone].reverse());
    expect(opened.wide[0]).toEqual(questionPlace('open', true).wide[0]);
  });

  it('are the slip less its line and its pads, and the names of the groups', () => {
    const line = 6;
    const column = faq.wide('faq-slip-columns', 1);
    expect(drawn(HEADLINE_PLACES.slip)).toEqual([
      [faq.phone('faq-slip-size'), SHEET.phone - line - 2 * faq.phone('faq-slip-pad', 1)],
      [
        faq.wide('faq-slip-size'),
        SHEET.wide - line - 2 * faq.wide('faq-slip-pad', 1) - faq.wide('faq-slip-gap') - column,
      ],
    ]);
    expect(drawn(HEADLINE_PLACES.group)).toEqual([
      [faq.phone('faq-heading-size'), SHEET.phone],
      [faq.wide('faq-heading-size'), SHEET.wide],
    ]);
    expect(drawn(HEADLINE_PLACES.groupIntro)[1]).toEqual([
      faq.wide('faq-heading-size'),
      faq.phone('faq-measure') * 16,
    ]);
  });
});

describe('the places of a guide', () => {
  it('are the headings of its text and of its foot', () => {
    const phone = guide.phone('guide-section-column');
    const wide = guide.wide('guide-section-column');
    expect(guide.wide('guide-section-max')).toBe(wide);
    expect(drawn(HEADLINE_PLACES.section)).toEqual([
      [guide.phone('guide-section-size'), phone],
      [guide.wide('guide-section-size'), wide],
    ]);
    expect(drawn(HEADLINE_PLACES.part)).toEqual([
      [guide.phone('guide-part-size'), phone],
      [guide.wide('guide-part-size'), wide],
    ]);
    expect(drawn(HEADLINE_PLACES.related)).toEqual([
      [guide.phone('guide-section-size'), SHEET.phone],
      [guide.wide('guide-section-size'), SHEET.wide],
    ]);
  });

  it('are the shop’s advertisements', () => {
    const lines = 2 * paper.phone('paper-ad-line') * 16;
    expect(drawn(HEADLINE_PLACES.ad)).toEqual([
      [paper.phone('paper-ad-size'), SHEET.phone - lines - 2 * paper.phone('paper-ad-pad', 1)],
      [paper.wide('paper-ad-size'), paper.wide('paper-ad-columns')],
    ]);
    expect(drawn(HEADLINE_PLACES.columnAd)).toEqual([
      [guide.phone('guide-ad-size'), SHEET.phone - lines - 2 * guide.phone('guide-ad-pad', 1)],
      [guide.wide('guide-ad-size'), guide.phone('guide-ad-column')],
    ]);
  });
});
