// @vitest-environment node
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { POSTER_PALETTES } from '~/lib/bikes/poster-order';
import { PUMP_PAINTS } from '~/lib/prices/pump-art';
import { readCss, rulesOf } from '~/testing/css-blocks';
import { contrast } from '~/testing/css-colours';

const css = readCss(join(import.meta.dirname, 'price-tokens.module.css'));

/** WCAG 1.4.3, body text. */
const BODY_TEXT = 4.5;
/** WCAG 1.4.3, text from 24 px, and 1.4.11, what shows a control. */
const LARGE_OR_CONTROL = 3;

/** The colours of a block by name: `--pc-sky` is "sky", `--dial-ink` is "dial-ink". */
function colours(selector: string): Record<string, string> {
  return Object.fromEntries(
    [...rulesOf(css, selector).matchAll(/--(?:pc-)?([\w-]+):\s*(#[0-9a-f]{6})\b/g)].map(
      ([, name, hex]) => [name ?? '', hex ?? ''],
    ),
  );
}

const day = colours('.tokens');
const night = { ...day, ...colours(":global(:root[data-mode='dark']) .tokens") };
const MODES = [
  ['day', day],
  ['night', night],
] as const;

describe('the price sign’s colours', () => {
  it.each(MODES)('have every small text at 4.5:1 by %s', (_, tokens) => {
    const pairs = [
      ['head', 'sky'],
      ['face-ink', 'face'],
      ['face-ink', 'face-edge'],
      ['face-soft', 'face'],
      ['face-soft', 'face-edge'],
      ['key-ink', 'key'],
      ['button-ink', 'button'],
      ['digit', 'leaf'],
      ['digit', 'leaf-top'],
      // The sections under the sign.
      ['head', 'lawn'],
      ['head', 'strip'],
      ['head', 'cream'],
      ['copy', 'lawn'],
      ['copy', 'strip'],
      ['copy', 'cream'],
      ['letter', 'board'],
      ['letter', 'board-foot'],
      ['column', 'board'],
      ['column', 'board-foot'],
      ['cap-ink', 'road'],
      ['late-free', 'cream'],
      ['late-hourly', 'cream'],
      ['late-day', 'cream'],
      ...POSTER_PALETTES.flatMap((palette) => [
        [`${palette}-ink`, palette],
        [`${palette}-ink`, `${palette}-glow`],
      ]),
    ];
    for (const [text = '', under = ''] of pairs) {
      expect(tokens[text], text).toBeDefined();
      expect(tokens[under], under).toBeDefined();
      expect(contrast(tokens[text], tokens[under]), `${text} on ${under}`).toBeGreaterThanOrEqual(
        BODY_TEXT,
      );
    }
  });

  // The pump is a picture of its own (lib/prices/pump-art); the page paints the words on it.
  it.each(MODES)('have the words on the pump at 4.5:1 by %s', (mode, tokens) => {
    const { plate, ring, cover } = PUMP_PAINTS[mode];
    for (const [text = '', under] of [
      ['dial-plate-ink', plate],
      ['dial-ink', plate],
      ['dial-ink', ring],
      ['cap-ink', cover],
      ['cap-ink', tokens['dial-cover']],
    ]) {
      expect(contrast(tokens[text], under), `${text} on ${under}`).toBeGreaterThanOrEqual(
        BODY_TEXT,
      );
    }
    // The words on the dark part bring its colour along: it must not show.
    expect(tokens['dial-cover']).toBe(cover);
  });

  it.each(MODES)('have the shop’s name and the focus ring at 3:1 by %s', (_, tokens) => {
    for (const [text = '', under = ''] of [
      ['cap-ink', 'cap'],
      ['cap-ink', 'cap-edge'],
      ['focus', 'sky'],
      ['focus-on-face', 'face'],
      ['focus-on-face', 'face-edge'],
    ]) {
      expect(contrast(tokens[text], tokens[under]), `${text} on ${under}`).toBeGreaterThanOrEqual(
        LARGE_OR_CONTROL,
      );
    }
  });

  it.each(MODES)('have a name too small to be large text at 4.5:1 by %s', (_, tokens) => {
    for (const under of ['cap-small', 'cap-edge']) {
      expect(tokens[under], under).toBeDefined();
      expect(contrast(tokens['cap-ink'], tokens[under]), under).toBeGreaterThanOrEqual(BODY_TEXT);
    }
  });

  it('hand each row the colours of its bike', () => {
    for (const palette of POSTER_PALETTES) {
      expect(rulesOf(css, `.palette[data-palette='${palette}']`)).toContain(`var(--pc-${palette})`);
    }
  });

  it('turn a leaf in 320 ms, 35 ms after the one on its right', () => {
    const tokens = rulesOf(css, '.tokens');
    expect(tokens).toContain('--p-duration-flip: 320ms;');
    expect(tokens).toContain('--p-delay-flip: 35ms;');
  });
});
