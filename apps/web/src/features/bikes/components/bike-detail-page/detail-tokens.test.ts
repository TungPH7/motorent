// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrast, hexTokens } from '~/testing/css-colours';

const css = readFileSync(join(import.meta.dirname, 'detail-tokens.module.css'), 'utf8');
/** The bars are written on in the yellow poster's ink. */
const posterCss = readFileSync(
  join(import.meta.dirname, '../poster-board/poster-tokens.module.css'),
  'utf8',
);
const aboutCss = readFileSync(
  join(import.meta.dirname, '../bike-about/bike-about.module.css'),
  'utf8',
);
const siteCss = readFileSync(join(import.meta.dirname, '../../../../styles/tokens.css'), 'utf8');

/** WCAG 1.4.3, body text. */
const BODY_TEXT = 4.5;

/** The page's own ground, by day and by night. */
const [dayPage, nightPage] = [...siteCss.matchAll(/--color-bg: (#[0-9a-f]{6});/g)].map(
  ([, hex]) => hex ?? '',
);

const DAY = /\n\.tokens \{([\s\S]*?)\n\}/;
const NIGHT = /\[data-mode='dark'\]\) \.tokens \{([\s\S]*?)\n\}/;
const day = {
  ...hexTokens(posterCss, DAY, 'poster'),
  ...hexTokens(css, DAY, 'detail'),
  page: dayPage,
};
const night = {
  ...day,
  ...hexTokens(posterCss, NIGHT, 'poster'),
  ...hexTokens(css, NIGHT, 'detail'),
  page: nightPage,
};

/** What is written on what. */
const PAIRS = [
  ['head', 'page'],
  ['soft', 'page'],
  ['yellow-ink', 'bar-day'],
  ['yellow-ink', 'bar-week'],
  ['yellow-ink', 'bar-month'],
  ['bar-side', 'bar-day'],
  ['bar-side', 'bar-week'],
  ['bar-side', 'bar-month'],
  ['ride-ink', 'ride'],
] as const;

describe('the colours under a model’s poster', () => {
  it.each([
    ['day', day],
    ['night', night],
  ])(
    'have every word at 4.5:1 by %s (WCAG 1.4.3)',
    (_, tokens: Record<string, string | undefined>) => {
      for (const [text, under] of PAIRS) {
        expect(contrast(tokens[text], tokens[under]), `${text} on ${under}`).toBeGreaterThanOrEqual(
          BODY_TEXT,
        );
      }
    },
  );

  it('leave a studio photo on its own white, at night too', () => {
    for (const tokens of [day, night]) expect(tokens).toHaveProperty('photo', '#ffffff');
    expect(aboutCss).toContain('background: var(--detail-color-photo);');
  });

  it('are all set again at night', () => {
    for (const name of new Set(PAIRS.flat())) {
      expect((night as Record<string, string | undefined>)[name], name).not.toBe(
        (day as Record<string, string | undefined>)[name],
      );
    }
  });
});
