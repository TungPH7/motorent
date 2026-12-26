// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { THEME_KEYS, themeAttributeValue } from '@motorent/contracts/themes';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(import.meta.dirname, 'tokens.css'), 'utf8');

/** The hex colours a block of tokens.css sets: light on :root, dark on [data-mode='dark']. */
function colours(selector: RegExp): Record<string, string> {
  const block = selector.exec(css)?.[1] ?? '';
  const entries: [string, string][] = [];
  for (const [, name, hex] of block.matchAll(/--(color-[\w-]+):\s*(#[0-9a-f]{6})\b/gi)) {
    if (name && hex) entries.push([name, hex]);
  }
  return Object.fromEntries(entries);
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((index) => {
    const channel = parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

const light = colours(/:root \{([\s\S]*?)\n {2}\}/);
const dark = { ...light, ...colours(/:root\[data-mode='dark'\] \{([\s\S]*?)\n {2}\}/) };

const PAGE_AND_SURFACE = ['color-bg', 'color-surface'];

/** The tokens of one mode with no holiday theme, or with the named one on top. */
function modeTokens(mode: 'light' | 'dark', theme: string | null): Record<string, string> {
  const base = mode === 'light' ? light : dark;
  if (theme === null) return base;
  const themed = colours(new RegExp(`:root\\[data-theme='${theme}'\\] \\{([\\s\\S]*?)\\n {2}\\}`));
  const themedDark =
    mode === 'dark'
      ? colours(
          new RegExp(
            `:root\\[data-theme='${theme}'\\]\\[data-mode='dark'\\] \\{([\\s\\S]*?)\\n {2}\\}`,
          ),
        )
      : {};
  return { ...base, ...themed, ...themedDark };
}

function failures(
  tokens: Record<string, string>,
  texts: string[],
  backgrounds: string[],
): string[] {
  return texts.flatMap((text) =>
    backgrounds.flatMap((background) => {
      const ratio = contrast(tokens[text] ?? '', tokens[background] ?? '');
      return ratio >= 4.5 ? [] : [`${text} on ${background}: ${ratio.toFixed(2)}`];
    }),
  );
}

describe('text colours', () => {
  for (const mode of ['light', 'dark'] as const) {
    it(`reach 4.5:1 on the page and on the surface in ${mode} mode (WCAG 1.4.3)`, () => {
      expect(
        failures(
          modeTokens(mode, null),
          [
            'color-ink',
            'color-muted',
            'color-brand-text',
            'color-accent',
            'color-status-available',
            'color-status-busy',
            'color-callout-info',
            'color-callout-warning',
          ],
          PAGE_AND_SURFACE,
        ),
      ).toEqual([]);
    });
  }
});

describe('holiday theme accents', () => {
  for (const key of THEME_KEYS) {
    const theme = themeAttributeValue(key);
    for (const mode of ['light', 'dark'] as const) {
      const tokens = modeTokens(mode, theme);

      it(`${theme} sets its own accent and tint in ${mode} mode`, () => {
        expect(tokens['color-accent']).not.toBe(modeTokens(mode, null)['color-accent']);
        expect(tokens['color-accent-tint']).not.toBe(modeTokens(mode, null)['color-accent-tint']);
      });

      it(`${theme} accent reaches 4.5:1 on the page, the surface and its tint in ${mode} mode`, () => {
        expect(
          failures(tokens, ['color-accent'], [...PAGE_AND_SURFACE, 'color-accent-tint']),
        ).toEqual([]);
      });
    }
  }
});

describe('the ring chat button of the home hero', () => {
  it('has letters at 4.5:1 on its disc in both modes (WCAG 1.4.3)', () => {
    expect(css).toContain('--color-hero-ring: var(--color-brand);');
    for (const tokens of [light, dark]) {
      expect(
        contrast(tokens['color-hero-ring-text'] ?? '', tokens['color-brand'] ?? ''),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
});
