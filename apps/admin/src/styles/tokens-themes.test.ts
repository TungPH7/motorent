import { THEME_KEYS, themeAttributeValue } from '@motorent/contracts/themes';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(import.meta.dirname, 'tokens.css'), 'utf8');
const webCss = readFileSync(
  join(import.meta.dirname, '../../../web/src/styles/tokens.css'),
  'utf8',
);

function block(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) return '';
  return css.slice(start, css.indexOf('}', start));
}

function value(source: string, name: string): string {
  return new RegExp(`--${name}:\\s*([^;]+);`).exec(source)?.[1]?.trim() ?? '';
}

/** A token's hex value; `var(--x)` follows to the :root definition. */
function hex(source: string, name: string): string {
  const raw = value(source, name);
  const ref = /^var\(--([\w-]+)\)$/.exec(raw);
  return ref?.[1] ? value(block(':root'), ref[1]) : raw;
}

type Rgb = [number, number, number];

function channels(color: string): Rgb {
  return [1, 3, 5].map((index) => parseInt(color.slice(index, index + 2), 16)) as Rgb;
}

/** A colour with an alpha byte (#rrggbbaa) laid over an opaque colour. */
function over(top: string, below: string): string {
  const alpha = top.length > 7 ? parseInt(top.slice(7, 9), 16) / 255 : 1;
  const mixed = channels(top).map((channel, index) =>
    Math.round(channel * alpha + (channels(below)[index] ?? 0) * (1 - alpha)),
  );
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function alphaOf(color: string): number {
  return color.length > 7 ? parseInt(color.slice(7, 9), 16) : 255;
}

function luminance(color: string): number {
  const [r, g, b] = [1, 3, 5].map((index) => {
    const channel = parseInt(color.slice(index, index + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

describe('holiday theme tokens', () => {
  for (const key of THEME_KEYS) {
    const theme = themeAttributeValue(key);
    for (const mode of ['light', 'dark'] as const) {
      const themed = block(
        mode === 'light'
          ? `html[data-theme='${theme}']`
          : `html[data-theme='${theme}'][data-mode='dark']`,
      );
      const base = mode === 'light' ? block(':root') : block(`html[data-mode='dark']`);
      const pages = [value(base, 'color-bg'), value(base, 'color-surface-solid')]
        .map((color) => color || value(block(':root'), 'color-surface-solid'))
        .filter((color) => color !== '');

      it(`${theme} recolours accent text and its wash in ${mode} mode, never the buttons`, () => {
        expect(hex(themed, 'accent-text')).toMatch(/^#[0-9a-f]{6}$/);
        expect(hex(themed, 'accent-soft')).toMatch(/^#[0-9a-f]{6}$/);
        expect(themed).not.toMatch(/--accent:/);
      });

      it(`${theme} accent text reaches 4.5:1 on the page, the surface and the wash in ${mode} mode`, () => {
        const text = hex(themed, 'accent-text');
        const backgrounds = [...pages, hex(themed, 'accent-soft')];
        expect(backgrounds.length).toBeGreaterThan(1);
        for (const background of backgrounds) {
          expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
        }
      });
    }
  }

  for (const mode of ['light', 'dark'] as const) {
    const base = mode === 'light' ? block(':root') : block(`html[data-mode='dark']`);
    const read = (name: string) => value(base, name) || value(block(':root'), name);
    const page = read('color-bg');
    const well = over(read('color-well'), page);
    const chrome = over(read('color-surface-glass-chrome'), read('wbg-2'));
    // The dock's active lens is a white gradient; its stronger (more opaque) stop is the worst case.
    const lensStops = value(base, 'lens') || value(block(':root'), 'lens');
    const lensTop = [...lensStops.matchAll(/#[0-9a-f]{8}/g)].map((stop) => stop[0]);
    const lens = over(
      lensTop.reduce((a, b) => (alphaOf(a) >= alphaOf(b) ? a : b), lensTop[0] ?? ''),
      chrome,
    );
    for (const key of THEME_KEYS) {
      const theme = themeAttributeValue(key);
      const themed = block(
        mode === 'light'
          ? `html[data-theme='${theme}']`
          : `html[data-theme='${theme}'][data-mode='dark']`,
      );

      it(`${theme} accent text on a well fill reaches 4.5:1 in ${mode} mode`, () => {
        expect(contrast(hex(themed, 'accent-text-well'), well)).toBeGreaterThanOrEqual(4.5);
      });

      it(`${theme} accent icon on the dock lens reaches 3:1 in ${mode} mode`, () => {
        expect(contrast(hex(themed, 'accent-text'), lens)).toBeGreaterThanOrEqual(3);
      });
    }

    it(`the default accent text on a well fill reaches 4.5:1 in ${mode} mode`, () => {
      expect(contrast(hex(base, 'accent-text-well'), well)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('never lets a theme recolour the hold bars, which keep their own tokens', () => {
    for (const key of THEME_KEYS) {
      const theme = themeAttributeValue(key);
      for (const selector of [
        `html[data-theme='${theme}']`,
        `html[data-theme='${theme}'][data-mode='dark']`,
      ]) {
        expect(block(selector)).not.toMatch(/--hold-/);
      }
    }
  });

  it('gives A1 and A2 the same accent and tint for every theme, in light and dark', () => {
    const webBlock = (theme: string, mode: 'light' | 'dark'): string => {
      const selector =
        mode === 'light'
          ? `:root[data-theme='${theme}'] {`
          : `:root[data-theme='${theme}'][data-mode='dark'] {`;
      const start = webCss.indexOf(selector);
      return start === -1 ? '' : webCss.slice(start, webCss.indexOf('}', start));
    };
    for (const key of THEME_KEYS) {
      const theme = themeAttributeValue(key);
      for (const mode of ['light', 'dark'] as const) {
        const admin = block(
          mode === 'light'
            ? `html[data-theme='${theme}']`
            : `html[data-theme='${theme}'][data-mode='dark']`,
        );
        const web = webBlock(theme, mode);
        expect(web).not.toBe('');
        expect(value(web, 'color-accent'), `${theme} ${mode} accent`).toBe(
          hex(admin, 'accent-text'),
        );
        expect(value(web, 'color-accent-tint'), `${theme} ${mode} tint`).toBe(
          hex(admin, 'accent-soft'),
        );
      }
    }
  });
});
