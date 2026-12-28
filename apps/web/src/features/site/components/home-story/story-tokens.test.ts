// @vitest-environment node
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(import.meta.dirname, '../../../..');
const TOKENS_FILE = 'features/site/components/home-story/story-tokens.module.css';
const css = readFileSync(join(SRC, TOKENS_FILE), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const siteTokens = readFileSync(join(SRC, 'styles/tokens.css'), 'utf8');

/**
 * The folders of the home story's code: the frames and the road (Tasks 4–9 add theirs) and the
 * sprite. None of them may paint with --color-accent, which holiday themes recolour.
 */
const STORY_FOLDERS = [
  'features/site/components/home-story',
  'features/site/components/scroll-road',
  'features/site/components/rent-steps',
  'features/site/components/guide-postcards',
  'features/site/components/price-receipt',
  'features/site/components/licence-desk',
  'features/site/components/shop-door-rating',
  'features/site/components/faq-tickets',
  'lib/story',
];

/**
 * Text on background in the story, with the ratio it must reach in both modes (WCAG 1.4.3: 4.5
 * for body text, 3 for large titles and for what a stamp prints past its paper). `page` is tokens.css's
 * --color-bg, the page under the frames. `paper`: the pair sits on paper (frame 4's contract slip, frame 5's postcards,
 * frame 6's receipt, frame 7's permits and licence card), which a filter dims at night
 * (--story-filter-paper; 'dim': --story-filter-paper-dim); it is measured as the eye sees it, both
 * colours through the filter ('background': the paper alone, a stamp's ink lying over it;
 * 'dim-cover': the lowest layer alone, dimmed, a stamp's backing and ink lying over it). A list of
 * backgrounds is a pile of layers, from the solid one at the bottom up: the text sits on what shows
 * through them all (frame 7's stamps, on their backing; frame 8's neon, on the door's glass).
 * Tasks 4–9 add their pairs.
 */
interface Pair {
  text: string;
  background: string | readonly string[];
  minimum: 4.5 | 3;
  paper?: true | 'dim' | 'background' | 'dim-cover';
}
const PAIRS: readonly Pair[] = [
  // Frame 4: the title, lead and steps on the page.
  { text: 'ink', background: 'page', minimum: 4.5 },
  { text: 'muted', background: 'page', minimum: 4.5 },
  // The sample chat: messages, times and the shop's status.
  { text: 'chat-ink', background: 'bubble-in', minimum: 4.5 },
  { text: 'chat-ink', background: 'bubble-out', minimum: 4.5 },
  { text: 'chat-ink', background: 'chat-head', minimum: 4.5 },
  { text: 'chat-meta', background: 'bubble-in', minimum: 4.5 },
  { text: 'chat-meta', background: 'bubble-out', minimum: 4.5 },
  { text: 'chat-meta', background: 'chat-head', minimum: 4.5 },
  // The contract slip and the passport stamp on it (its words carry the promise), as seen.
  { text: 'slip-ink', background: 'slip', minimum: 4.5, paper: true },
  { text: 'slip-muted', background: 'slip', minimum: 4.5, paper: true },
  // The stamp lies beside the slip's filter, over its edge: on the paper and on the page.
  { text: 'stamp-ink', background: 'slip', minimum: 4.5, paper: 'background' },
  { text: 'stamp-ink', background: 'page', minimum: 3 },
  // The hotel tag, the km posts and the red tags (post band, key tag).
  { text: 'tag-ink', background: 'tag', minimum: 4.5 },
  { text: 'km-ink', background: 'km-face', minimum: 4.5 },
  { text: 'on-red', background: 'red', minimum: 4.5 },
  // Frame 5: the title and the link to every guide, on the journal.
  { text: 'ink', background: 'journal', minimum: 4.5 },
  // The postcards: the title, the description, the cue and the postmark's words, as seen.
  { text: 'card-ink', background: 'card', minimum: 4.5, paper: true },
  { text: 'card-muted', background: 'card', minimum: 4.5, paper: true },
  { text: 'card-link', background: 'card', minimum: 4.5, paper: true },
  { text: 'postmark', background: 'card', minimum: 4.5, paper: true },
  // Frame 6: the receipt's lines, as seen, the note beside the map, the caption on its paper.
  { text: 'receipt-ink', background: 'receipt', minimum: 4.5, paper: 'dim' },
  { text: 'receipt-muted', background: 'receipt', minimum: 4.5, paper: 'dim' },
  { text: 'accent-text', background: 'page', minimum: 4.5 },
  { text: 'ink', background: 'map-paper', minimum: 4.5 },
  { text: 'muted', background: 'map-paper', minimum: 4.5 },
  // Frame 7: the words and the captions on the panel, the booklets' print on their covers.
  { text: 'ink', background: 'panel', minimum: 4.5 },
  { text: 'muted', background: 'panel', minimum: 4.5 },
  { text: 'idp-ink', background: 'idp', minimum: 4.5, paper: 'dim' },
  { text: 'old-ink', background: 'old', minimum: 4.5, paper: 'dim' },
  // Each stamp lies partly on its booklet, partly on the panel: its ink on its backing, over both.
  { text: 'ok-ink', background: ['idp', 'stamp-back'], minimum: 4.5, paper: 'dim-cover' },
  { text: 'no-ink', background: ['old', 'stamp-back'], minimum: 4.5, paper: 'dim-cover' },
  { text: 'ok-ink', background: ['panel', 'stamp-back'], minimum: 4.5 },
  { text: 'no-ink', background: ['panel', 'stamp-back'], minimum: 4.5 },
  // The licence card, at both ends of its sheen, as seen.
  { text: 'licence-card-ink', background: 'card-a', minimum: 4.5, paper: 'dim' },
  { text: 'licence-card-ink', background: 'card-b', minimum: 4.5, paper: 'dim' },
  // Frame 8: the title and the lead on the wall, the decal's print, the words of the red button
  // and of the sign ('on-red' on 'red', above).
  { text: 'ink', background: 'wall', minimum: 4.5 },
  { text: 'muted', background: 'wall', minimum: 4.5 },
  { text: 'decal-ink', background: 'decal', minimum: 4.5 },
  { text: 'decal-muted', background: 'decal', minimum: 4.5 },
  // The neon name and trade at the top of the glass, which the reflection sweeps on hover.
  { text: 'neon', background: ['door-frame', 'glass-a', 'glass-top'], minimum: 4.5 },
  { text: 'neon', background: ['door-frame', 'glass-a', 'glass-top', 'reflect'], minimum: 4.5 },
  // Frame 9: a ticket's question and its answer (the title and the link: 'ink' on 'page', above).
  { text: 'ticket-ink', background: 'ticket', minimum: 4.5 },
  { text: 'ticket-muted', background: 'ticket', minimum: 4.5 },
];

/** The custom properties a block sets, by name (without the leading dashes). */
function declarations(block: string): Record<string, string> {
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name = '', value = '']) => [
      name,
      value.trim(),
    ]),
  );
}
const blockOf = (text: string, selector: string) =>
  new RegExp(`${selector}\\s*\\{([^}]*)\\}`).exec(text)?.[1] ?? '';

const light = declarations(blockOf(css, '(?:^|\\n)\\.tokens'));
const dark = declarations(blockOf(css, ":global\\(:root\\[data-mode='dark'\\]\\) \\.tokens"));
const page = {
  light: declarations(blockOf(siteTokens, ':root'))['color-bg'],
  dark: declarations(blockOf(siteTokens, ":root\\[data-mode='dark'\\]"))['color-bg'],
};

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((index) => {
    const channel = parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high = 0, low = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

/**
 * The night paper filter's factor (--story-filter-paper: brightness(n)). Chrome's brightness()
 * multiplies each sRGB channel by it (checked on screenshots: #f1ece2 shows as #e0dbd2).
 */
const brightnessOf = (token: string) =>
  Number(/^brightness\(([\d.]+)\)$/.exec(light[token] ?? '')?.[1]);
const PAPER_BRIGHTNESS = brightnessOf('story-filter-paper');
const DIM_BRIGHTNESS = brightnessOf('story-filter-paper-dim');

/** A colour as it shows through the paper filter. */
function throughPaper(hex: string, brightness = PAPER_BRIGHTNESS): string {
  return `#${[1, 3, 5]
    .map((index) =>
      Math.round(parseInt(hex.slice(index, index + 2), 16) * brightness)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** What shows of a pile of layers, the bottom one solid, the others #rrggbb or rgba(…). */
function flattened(layers: readonly string[]): string {
  const channels = (colour: string) =>
    colour.startsWith('#')
      ? [...[1, 3, 5].map((index) => parseInt(colour.slice(index, index + 2), 16)), 1]
      : [...colour.matchAll(/[\d.]+/g)].map(([value]) => Number(value));
  const seen = layers.map(channels).reduce((below, layer) => {
    const alpha = layer[3] ?? 1;
    return below.map((value, index) => (layer[index] ?? 0) * alpha + value * (1 - alpha));
  });
  return `#${seen
    .slice(0, 3)
    .map((value) => Math.round(value).toString(16).padStart(2, '0'))
    .join('')}`;
}

/** A colour of the story in one mode: `page` is the page's background, the rest story tokens. */
function colour(name: string, mode: 'light' | 'dark'): string {
  if (name === 'page') return page[mode] ?? '';
  return (mode === 'light' ? light : dark)[`story-color-${name}`] ?? '';
}

describe('story tokens', () => {
  it('every --story- colour has a dark value', () => {
    const colours = (tokens: Record<string, string>) =>
      Object.keys(tokens)
        .filter((name) => name.startsWith('story-color-'))
        .sort();
    expect(colours(light).length).toBeGreaterThan(0);
    expect(colours(dark)).toEqual(colours(light));
    // Only colours change at night: sizes and layers are set once.
    expect(Object.keys(dark).filter((name) => !name.startsWith('story-color-'))).toEqual([]);
  });

  it('no --story- token is declared outside story-tokens.module.css', () => {
    const sheets = globSync('**/*.css', { cwd: SRC }).map((path) => path.replaceAll('\\', '/'));
    expect(sheets).toContain(TOKENS_FILE);
    const declaring = sheets.filter(
      (path) =>
        path !== TOKENS_FILE && /--story-[\w-]+\s*:/.test(readFileSync(join(SRC, path), 'utf8')),
    );
    expect(declaring).toEqual([]);
    // Every token here is a story token (or the road's layer), carried by the story's root only.
    expect(Object.keys(light).filter((name) => !/^(story|z-story)-/.test(name))).toEqual([]);
    expect(css).not.toMatch(/:root\s*\{/);
  });

  it('no story module uses --color-accent', () => {
    const files = STORY_FOLDERS.flatMap((folder) =>
      globSync('**/*.{css,ts,tsx}', { cwd: join(SRC, folder) })
        .filter((path) => !/\.test\.tsx?$/.test(path))
        .map((path) => join(folder, path)),
    );
    expect(files.length).toBeGreaterThan(0);
    const accented = files.filter((path) =>
      /var\(\s*--color-accent/.test(readFileSync(join(SRC, path), 'utf8')),
    );
    expect(accented).toEqual([]);
  });

  it("reads the page's background from tokens.css for the text pairs", () => {
    expect(colour('page', 'light')).toBe('#ffffff');
    expect(colour('page', 'dark')).toBe('#111113');
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21);
  });

  it('every text/background pair reaches its contrast in both modes', () => {
    expect(PAPER_BRIGHTNESS).toBeGreaterThan(0);
    expect(DIM_BRIGHTNESS).toBeGreaterThan(0);
    expect(throughPaper('#f1ece2')).toBe('#e0dbd2');
    expect(flattened(['#000000', 'rgba(255, 255, 255, 0.5)'])).toBe('#808080');
    const failures = PAIRS.flatMap(({ text, background, minimum, paper }) =>
      (['light', 'dark'] as const).flatMap((mode) => {
        const layers = typeof background === 'string' ? [background] : background;
        const onPaper = (name: string) =>
          paper === 'background'
            ? name !== text
            : paper === 'dim-cover'
              ? name === layers[0]
              : paper !== undefined;
        // The filter applies at night only (the frames' own modules).
        const seen = (name: string) =>
          mode === 'dark' && onPaper(name)
            ? throughPaper(
                colour(name, mode),
                paper === 'dim' || paper === 'dim-cover' ? DIM_BRIGHTNESS : PAPER_BRIGHTNESS,
              )
            : colour(name, mode);
        const ratio = contrast(seen(text), flattened(layers.map(seen)));
        return ratio >= minimum
          ? []
          : [`${text} on ${layers.join(' + ')} (${mode}): ${ratio.toFixed(2)}`];
      }),
    );
    expect(failures).toEqual([]);
  });

  it('puts the road under the consent banner and the dock', () => {
    const layers = declarations(blockOf(siteTokens, ':root'));
    const road = Number(light['z-story-road']);
    expect(road).toBeGreaterThan(0);
    expect(road).toBeLessThan(Number(layers['z-banner']));
    expect(road).toBeLessThan(Number(layers['z-dock']));
  });
});
