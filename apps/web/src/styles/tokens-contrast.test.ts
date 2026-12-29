// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { THEME_KEYS, themeAttributeValue } from '@motorent/contracts/themes';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(import.meta.dirname, 'tokens.css'), 'utf8');
/** The home page's own tokens: its hero and its islands. */
const homeCss = readFileSync(
  join(import.meta.dirname, '../features/site/components/home-page/home-tokens.module.css'),
  'utf8',
);

const LIGHT = /:root \{([\s\S]*?)\n {2}\}/;
const DARK = /:root\[data-mode='dark'\] \{([\s\S]*?)\n {2}\}/;
const HOME_LIGHT = /\n\.tokens \{([\s\S]*?)\n\}/;
const HOME_DARK = /\n:global\(:root\[data-mode='dark'\]\) \.tokens \{([\s\S]*?)\n\}/;

/** The hex colours a block of a stylesheet sets: light on :root, dark on [data-mode='dark']. */
function colours(selector: RegExp, sheet = css): Record<string, string> {
  const block = selector.exec(sheet)?.[1] ?? '';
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

const light = { ...colours(LIGHT), ...colours(HOME_LIGHT, homeCss) };
const dark = { ...light, ...colours(DARK), ...colours(HOME_DARK, homeCss) };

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

/** WCAG 1.4.3: body text needs 4.5:1, large text (the hero's title) 3:1. */
const BODY_TEXT = 4.5;
const LARGE_TEXT = 3;

function failures(
  tokens: Record<string, string>,
  texts: string[],
  backgrounds: string[],
  minimum = BODY_TEXT,
): string[] {
  return texts.flatMap((text) =>
    backgrounds.flatMap((background) => {
      const ratio = contrast(tokens[text] ?? '', tokens[background] ?? '');
      return ratio >= minimum ? [] : [`${text} on ${background}: ${ratio.toFixed(2)}`];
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

/** The rgba() colours a block of a stylesheet sets, as [r, g, b, alpha]. */
function translucents(
  selector: RegExp,
  sheet = css,
): Record<string, [number, number, number, number]> {
  const block = selector.exec(sheet)?.[1] ?? '';
  const entries: [string, [number, number, number, number]][] = [];
  for (const [, name, r, g, b, a] of block.matchAll(
    /--(color-[\w-]+):\s*rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/gi,
  )) {
    if (name) entries.push([name, [Number(r), Number(g), Number(b), Number(a)]]);
  }
  return Object.fromEntries(entries);
}

/** A translucent colour laid over an opaque one, as the hex the eye sees. */
function over([r, g, b, alpha]: [number, number, number, number], hex: string): string {
  const channel = (top: number, index: number) => {
    const bottom = parseInt(hex.slice(index, index + 2), 16);
    return Math.round(top * alpha + bottom * (1 - alpha))
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(r, 1)}${channel(g, 3)}${channel(b, 5)}`;
}

describe('the island section of the home page', () => {
  const SKY = ['color-island-sky-top', 'color-island-sky-mid', 'color-island-sky-bottom'];
  const translucent = {
    light: translucents(HOME_LIGHT, homeCss),
    dark: { ...translucents(HOME_LIGHT, homeCss), ...translucents(HOME_DARK, homeCss) },
  };

  for (const mode of ['light', 'dark'] as const) {
    const tokens = modeTokens(mode, null);
    const soft = translucent[mode]['color-island-item-soft'];
    // The list's pale cards are see-through: what shows is the card over each stop of the sky.
    const softOverSky = Object.fromEntries(
      SKY.map((stop) => [`soft card over ${stop}`, soft ? over(soft, tokens[stop] ?? '') : '']),
    );
    // So are the chips at night: the pill, the landmark and the hint, each over the sky.
    const chip = translucent[mode]['color-island-chip'];
    const CHIPS = SKY.map((stop) => `chip over ${stop}`);
    const chipOverSky = Object.fromEntries(
      SKY.map((stop, index) => [
        CHIPS[index] ?? '',
        chip ? over(chip, tokens[stop] ?? '') : (tokens['color-island-chip'] ?? ''),
      ]),
    );
    const all = { ...tokens, ...softOverSky, ...chipOverSky };

    it(`has text at 4.5:1 on the sky, the chips and the list in ${mode} mode (WCAG 1.4.3)`, () => {
      expect(soft).toBeDefined();
      expect(
        failures(
          all,
          ['color-island-ink', 'color-island-muted'],
          [...SKY, ...CHIPS, 'color-island-item', ...Object.keys(softOverSky)],
        ),
      ).toEqual([]);
      // The counter's number stands on the sky under the stage, below its middle stop; the pill's
      // words and today's status on their chips.
      expect(
        failures(
          all,
          ['color-island-accent'],
          [...SKY.filter((s) => !s.endsWith('top')), ...CHIPS],
        ),
      ).toEqual([]);
      expect(
        failures(all, ['color-status-available', 'color-status-busy', 'color-island-muted'], CHIPS),
      ).toEqual([]);
    });
  }
});

describe('the home hero with a rider photo', () => {
  const heroCss = readFileSync(
    join(import.meta.dirname, '../features/site/components/home-hero/home-hero.module.css'),
    'utf8',
  );

  it('puts its stage on the dark photo stage token, under the photo', () => {
    expect(heroCss).toMatch(
      /\.hero\[data-scene='rider'\] \.stage \{\s*background: var\(--color-hero-stage-photo\);/,
    );
  });

  // Until the photo loads, or for good when it fails, the copy over it stands on the stage itself.
  for (const mode of ['light', 'dark'] as const) {
    it(`has its title at 3:1 and its lead at 4.5:1 on that stage in ${mode} mode (WCAG 1.4.3)`, () => {
      const tokens = modeTokens(mode, null);
      const stage = ['color-hero-stage-photo'];
      expect(failures(tokens, ['color-hero-on-photo'], stage, LARGE_TEXT)).toEqual([]);
      // From 48rem the lead stands on the stage too, in the same colour.
      expect(failures(tokens, ['color-hero-on-photo'], stage, BODY_TEXT)).toEqual([]);
    });
  }
});

describe('the footer card', () => {
  for (const mode of ['light', 'dark'] as const) {
    it(`has its words at 4.5:1 on the card in ${mode} mode (WCAG 1.4.3)`, () => {
      const tokens = modeTokens(mode, null);
      const seeThrough = {
        ...translucents(LIGHT),
        ...(mode === 'dark' ? translucents(DARK) : {}),
      };
      const card = tokens['color-footer'] ?? '';
      const words = ['color-footer-soft', 'color-footer-faint'];
      const onCard = Object.fromEntries(
        words.map((name) => {
          const colour = seeThrough[name];
          return [name, colour ? over(colour, card) : ''];
        }),
      );
      expect(
        failures({ ...tokens, ...onCard }, ['color-footer-ink', ...words], ['color-footer']),
      ).toEqual([]);
    });
  }
});

describe('the ring chat button of the home hero', () => {
  it('has letters at 4.5:1 on its disc in both modes (WCAG 1.4.3)', () => {
    expect(homeCss).toContain('--color-hero-ring: var(--color-brand);');
    for (const tokens of [light, dark]) {
      expect(
        contrast(tokens['color-hero-ring-text'] ?? '', tokens['color-brand'] ?? ''),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
});
