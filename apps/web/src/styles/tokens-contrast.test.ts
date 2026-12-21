// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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

describe('text colours', () => {
  for (const [mode, tokens] of [
    ['light', light],
    ['dark', dark],
  ] as const) {
    it(`reach 4.5:1 on the page and on the surface in ${mode} mode (WCAG 1.4.3)`, () => {
      const failures = [
        'color-ink',
        'color-muted',
        'color-brand-text',
        'color-status-available',
        'color-status-busy',
        'color-callout-info',
        'color-callout-warning',
      ].flatMap((text) =>
        ['color-bg', 'color-surface'].flatMap((background) => {
          const ratio = contrast(tokens[text] ?? '', tokens[background] ?? '');
          return ratio >= 4.5 ? [] : [`${text} on ${background}: ${ratio.toFixed(2)}`];
        }),
      );
      expect(failures).toEqual([]);
    });
  }
});
