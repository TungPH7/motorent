import { THEME_KEYS, themeAttributeValue } from '@motorent/contracts/themes';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(import.meta.dirname, 'tokens.css'), 'utf8');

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
});
