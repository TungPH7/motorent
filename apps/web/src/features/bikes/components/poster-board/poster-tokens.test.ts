// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { POSTER_PALETTES } from '~/lib/bikes/poster-order';
import { contrast, hexTokens } from '~/testing/css-colours';

const css = readFileSync(join(import.meta.dirname, 'poster-tokens.module.css'), 'utf8');
/** The tokens of the bikes page alone. */
const boardCss = readFileSync(join(import.meta.dirname, 'board-tokens.module.css'), 'utf8');

/** WCAG 1.4.3, body text. */
const BODY_TEXT = 4.5;
/** WCAG 1.4.11, what shows the state of a control. */
const CONTROL_STATE = 3;

const colours = (block: RegExp) => ({
  ...hexTokens(css, block, 'poster'),
  ...hexTokens(boardCss, block, 'poster'),
});

const day = colours(/\n\.tokens \{([\s\S]*?)\n\}/);
const night = { ...day, ...colours(/\[data-mode='dark'\]\) \.tokens \{([\s\S]*?)\n\}/) };
const POSTERS = POSTER_PALETTES.flatMap((palette) => [palette, `${palette}-gone`]);

describe('the posters’ colours', () => {
  it.each([
    ['day', day],
    ['night', night],
  ])('have text at 4.5:1 on the paper and on the giant word by %s (WCAG 1.4.3)', (_, tokens) => {
    for (const poster of POSTERS) {
      for (const text of ['ink', 'soft']) {
        for (const under of ['paper', 'word']) {
          expect(
            contrast(tokens[`${poster}-${text}`], tokens[`${poster}-${under}`]),
            `${poster}: ${text} on ${under}`,
          ).toBeGreaterThanOrEqual(BODY_TEXT);
        }
      }
    }
    expect(contrast(tokens['button-ink'], tokens.button)).toBeGreaterThanOrEqual(BODY_TEXT);
    expect(contrast(tokens['tag-ink'], tokens.tag)).toBeGreaterThanOrEqual(BODY_TEXT);
  });

  it.each([
    ['day', day],
    ['night', night],
  ])('have the year and the months on the paint chips at 4.5:1 by %s', (_, tokens) => {
    expect(contrast(tokens['chip-ink'], tokens.chip)).toBeGreaterThanOrEqual(BODY_TEXT);
    expect(contrast(tokens.month, tokens.leaf)).toBeGreaterThanOrEqual(BODY_TEXT);
    expect(contrast(tokens.calendar, tokens.leaf)).toBeGreaterThanOrEqual(BODY_TEXT);
  });

  it('have the ring of the chosen chip at 3:1 on the paper (WCAG 1.4.11)', () => {
    for (const poster of POSTERS) {
      // The light ring is for the teal poster of a free bike, and for every poster at night.
      const byDay = poster === 'teal' ? 'chip-ring-light' : 'chip-ring';
      expect(
        contrast(day[byDay], day[`${poster}-paper`]),
        `${poster} by day`,
      ).toBeGreaterThanOrEqual(CONTROL_STATE);
      expect(
        contrast(night['chip-ring-light'], night[`${poster}-paper`]),
        `${poster} at night`,
      ).toBeGreaterThanOrEqual(CONTROL_STATE);
    }
  });

  it('are all set again at night', () => {
    for (const poster of POSTERS) {
      expect(night[`${poster}-paper`], poster).not.toBe(day[`${poster}-paper`]);
    }
  });

  it('are handed to the poster of each colour, free or not', () => {
    for (const palette of POSTER_PALETTES) {
      expect(css).toContain(`.palette[data-palette='${palette}'] {`);
      expect(css).toContain(`.palette[data-palette='${palette}'][data-gone='true'] {`);
    }
  });
});
