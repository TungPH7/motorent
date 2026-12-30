// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { GUIDE_TOPICS } from '@motorent/contracts/articles';
import { describe, expect, it } from 'vitest';
import { contrast, hexTokens } from '~/testing/css-colours';

const css = readFileSync(join(import.meta.dirname, 'paper-tokens.module.css'), 'utf8');

/** WCAG 1.4.3: body text, and text from 24 px on. */
const BODY_TEXT = 4.5;
const LARGE_TEXT = 3;

const day = hexTokens(css, /\n\.tokens \{([\s\S]*?)\n\}/, 'paper');
const night = {
  ...day,
  ...hexTokens(css, /\[data-mode='dark'\]\) \.tokens \{([\s\S]*?)\n\}/, 'paper'),
};
/** The topics as the tokens name them, and the page of guides without one. */
const BLOCKS = ['road', 'law', 'rent', 'food', 'none'];

describe.each([
  ['day', day],
  ['night', night],
])('the newspaper’s colours by %s', (_, tokens) => {
  const ratio = (text: string, under: string) => contrast(tokens[text], tokens[under]);

  it('have every text on the paper at 4.5:1 (WCAG 1.4.3)', () => {
    for (const text of ['ink', 'body', 'soft', 'road-tag', 'law-tag', 'rent-tag', 'food-tag']) {
      expect(ratio(text, 'sheet'), text).toBeGreaterThanOrEqual(BODY_TEXT);
    }
    expect(ratio('red', 'sheet')).toBeGreaterThanOrEqual(LARGE_TEXT);
  });

  it('have the words on each topic’s colour at 4.5:1', () => {
    for (const block of BLOCKS) {
      expect(ratio(`${block}-ink`, block), block).toBeGreaterThanOrEqual(BODY_TEXT);
    }
  });

  it('have the lead’s strip, the button and the page number at 4.5:1', () => {
    expect(ratio('strip-ink', 'strip')).toBeGreaterThanOrEqual(BODY_TEXT);
    expect(ratio('button-ink', 'button')).toBeGreaterThanOrEqual(BODY_TEXT);
    expect(ratio('sheet', 'ink')).toBeGreaterThanOrEqual(BODY_TEXT);
  });
});

describe('the faces that stand in for the brand one', () => {
  it('are there for each weight the pages use, not the next one', () => {
    const [, tokens = ''] = /\n\.tokens \{([\s\S]*?)\n\}/.exec(css) ?? [];
    const used = [...tokens.matchAll(/--paper-weight-(?:headline|topic|name): (\d+);/g)];
    expect(used).toHaveLength(3);
    for (const family of ['Segoe', 'Arial']) {
      const faces = [
        ...css.matchAll(new RegExp(`'Paper ${family}';\\s+font-weight: (\\d+)(?: (\\d+))?;`, 'g')),
      ];
      for (const [, weight] of used) {
        const face = faces.find(
          ([, from, to = from]) => Number(from) <= Number(weight) && Number(weight) <= Number(to),
        );
        expect(face, `${family} ${weight}`).toBeDefined();
      }
    }
  });
});

describe('the newspaper’s colours', () => {
  it('are all set again at night', () => {
    for (const name of ['sheet', 'ink', 'body', 'soft', 'red', 'strip', 'button', ...BLOCKS]) {
      expect(night[name], name).not.toBe(day[name]);
    }
  });

  it('are handed to the page of each topic', () => {
    for (const topic of GUIDE_TOPICS) expect(css).toContain(`.palette[data-topic='${topic}'] {`);
  });
});
