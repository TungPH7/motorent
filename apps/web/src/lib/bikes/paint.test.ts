// @vitest-environment node
import { join } from 'node:path';
import { BIKE_COLORS, type BikeColor } from '@motorent/contracts/bike-colors';
import { describe, expect, it } from 'vitest';
import { readCss, rulesOf } from '~/testing/css-blocks';
import { PAINT_CLASS } from './paint';

const css = readCss(join(import.meta.dirname, 'paint-tokens.module.css'));
/** Two paints closer than this in RGB read as one colour on a small chip. */
const MIN_DISTANCE = 45;

function token(color: BikeColor, name: string): string {
  const rule = rulesOf(css, `.${PAINT_CLASS[color]}`);
  return new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`).exec(rule)?.[1] ?? '';
}

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const distance = (a: string, b: string) =>
  Math.hypot(...channels(a).map((channel, index) => channel - (channels(b)[index] ?? 0)));

describe('the paints', () => {
  it('have one class for every colour, and no other class', () => {
    expect(Object.keys(PAINT_CLASS).sort()).toEqual([...BIKE_COLORS].sort());
    const classes = [...css.matchAll(/\.([a-z][\w-]*)\s*\{/gi)].map(([, name]) => name);
    expect(classes.sort()).toEqual(Object.values(PAINT_CLASS).sort());
  });

  it.each(BIKE_COLORS)('set the colour and its lighter side for %s', (color) => {
    expect(token(color, 'paint-color')).toMatch(/^#/);
    expect(token(color, 'paint-color-light')).toMatch(/^#/);
    expect(token(color, 'paint-color-light')).not.toBe(token(color, 'paint-color'));
  });

  it('are told apart from each other', () => {
    for (const [index, one] of BIKE_COLORS.entries()) {
      for (const other of BIKE_COLORS.slice(index + 1)) {
        expect(
          distance(token(one, 'paint-color'), token(other, 'paint-color')),
          `${one} and ${other}`,
        ).toBeGreaterThanOrEqual(MIN_DISTANCE);
      }
    }
  });
});
