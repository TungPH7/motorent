// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8');

describe('global CSS', () => {
  it('draws Vietnamese letters with the brand font in every language, CJK pages included', () => {
    const stacks = [...read('tokens.css').matchAll(/--(font-sans[\w-]*):\s*([^;]+);/g)];
    expect(stacks.map(([, name]) => name)).toEqual([
      'font-sans',
      'font-sans-ko',
      'font-sans-ja',
      'font-sans-zh',
    ]);
    // The Latin face's metric fallback is Arial with no range: it must come after the Vietnamese face.
    for (const [, name, stack] of stacks) {
      expect(stack?.trim(), name).toMatch(
        /^'Price signs',\s*var\(--font-gsf-vi\),\s*var\(--font-gsf-latin\)/,
      );
    }
  });

  it('draws the dong and the "about" sign, and only them, with a font of the device', () => {
    // First in the stack, so it must never reach another letter, nor download anything.
    const faces = [...read('tokens.css').matchAll(/@font-face \{([^}]*)\}/g)].map(
      ([, face]) => face,
    );
    expect(faces).toHaveLength(3);
    for (const face of faces) {
      expect(face).toContain("font-family: 'Price signs';");
      expect(face).toContain('unicode-range: U+2248, U+20AB;');
      expect(face).not.toContain('url(');
    }
  });

  it("keeps the video cover's focus ring inside the frame that clips it (WCAG 2.4.7)", () => {
    const css = read('../features/articles/components/article-video/article-video.module.css');
    expect(css).toMatch(/\.frame \{[^}]*overflow: hidden;/);
    expect(css).toMatch(
      /\.cover:focus-visible \{[^}]*outline-offset: calc\(-1 \* \(var\(--focus-width\) \+ var\(--focus-offset\)\)\);/,
    );
  });

  it("scales and lifts the phone hero's chat button to the sizes the tokens name", () => {
    const tokens = read('tokens.css');
    const rem = (name: string) =>
      Number(new RegExp(`--${name}:\\s*(-?[\\d.]+)rem;`).exec(tokens)?.[1]);
    const [, hero, plain] = /--chat-hero-scale: calc\(([\d.]+) \/ ([\d.]+)\);/.exec(tokens) ?? [];
    expect([Number(hero), Number(plain)]).toEqual([rem('size-chat-hero'), rem('size-chat')]);
    expect(rem('chat-hero-lift')).toBe(rem('space-16') - rem('space-18'));
  });

  it('skips laying out what starts below the first screen until it is scrolled to', () => {
    // The first layout shapes every text on the page (the footer's CJK language names included):
    // the footer and the rows of posters wait until they near the screen, with a token size meanwhile.
    for (const file of [
      '../components/layout/site-footer/site-footer.module.css',
      '../features/bikes/components/poster-row/poster-row.module.css',
    ]) {
      const css = read(file);
      expect(css, file).toMatch(/content-visibility: auto;/);
      // The height only: a placeholder width would make a card wider than a 375 px screen.
      expect(css, file).toMatch(
        /contain-intrinsic-block-size: auto var\(--(?:poster-)?size-[\w-]+\);/,
      );
      expect(css, file).not.toMatch(/contain-intrinsic-size:/);
    }
  });

  it("lets nothing move with the footer's placeholder height (no layout shift on a short page)", () => {
    // On a page short enough to show the footer on the first screen, Chromium lays the footer out
    // at its placeholder height first and at its own height in the next rendering pass. Lighthouse
    // desktop counted what that moved as a layout shift of 0.0236 on /en/faq.
    const base = read('base.css');
    // A scrollbar there in one pass and gone in the next would move every centred box sideways.
    expect(base).toMatch(/html \{[^}]*overflow-y: scroll;/);
    // main takes the room a short page leaves; its blocks stay at its top instead of spreading.
    const main = /\bmain \{([^}]*)\}/.exec(base)?.[1] ?? '';
    expect(main).toMatch(/flex-grow: 1;/);
    expect(main).toMatch(/align-content: start;/);
  });
});
