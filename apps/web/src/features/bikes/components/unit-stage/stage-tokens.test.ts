// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrast, hexTokens } from '~/testing/css-colours';

const css = readFileSync(join(import.meta.dirname, 'stage-tokens.module.css'), 'utf8');

/** WCAG 1.4.3, body text. */
const BODY_TEXT = 4.5;

const day = hexTokens(css, /\n\.stage\[data-bikes\] \{([\s\S]*?)\n\}/, 'stage');
const night = {
  ...day,
  ...hexTokens(css, /\[data-mode='dark'\]\) \.stage\[data-bikes\] \{([\s\S]*?)\n\}/, 'stage'),
};

describe('the paint card’s colours', () => {
  it.each([
    ['day', day],
    ['night', night],
  ])('have every word at 4.5:1 on the paper and on the chosen row by %s', (_, tokens) => {
    for (const text of ['ink', 'soft', 'free']) {
      for (const under of ['paper', 'chosen']) {
        expect(contrast(tokens[text], tokens[under]), `${text} on ${under}`).toBeGreaterThanOrEqual(
          BODY_TEXT,
        );
      }
    }
    expect(contrast(tokens['plate-ink'], tokens.plate)).toBeGreaterThanOrEqual(BODY_TEXT);
    expect(contrast(tokens['tag-ink'], tokens.tag)).toBeGreaterThanOrEqual(BODY_TEXT);
  });

  it('are set again at night: the lamp is low, the paper stays paper', () => {
    for (const name of ['paper', 'chosen', 'line', 'soft', 'free', 'plate']) {
      expect(night[name], name).not.toBe(day[name]);
    }
  });
});
