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
      expect(stack?.trim(), name).toMatch(/^var\(--font-gsf-vi\),\s*var\(--font-gsf-latin\)/);
    }
  });

  it('scrolls a focused element clear of the sticky header (WCAG 2.4.11)', () => {
    expect(read('base.css')).toMatch(
      /html \{[^}]*scroll-padding-block-start: var\(--size-header\);/,
    );
    expect(read('tokens.css')).toMatch(/--size-header: [\d.]+rem;/);
  });

  it('skips laying out what starts below the first screen until it is scrolled to', () => {
    // The first layout shapes every text on the page (the footer's CJK language names included):
    // the footer and the model cards wait until they near the screen, with a token size meanwhile.
    for (const file of [
      '../components/layout/site-footer/site-footer.module.css',
      '../components/bikes/model-grid/model-grid.module.css',
    ]) {
      const css = read(file);
      expect(css, file).toMatch(/content-visibility: auto;/);
      // The height only: a placeholder width would make a card wider than a 375 px screen.
      expect(css, file).toMatch(/contain-intrinsic-block-size: auto var\(--size-[\w-]+\);/);
      expect(css, file).not.toMatch(/contain-intrinsic-size:/);
    }
  });
});
