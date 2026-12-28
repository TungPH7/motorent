import { render } from '@testing-library/react';
import { THEME_KEYS } from '@motorent/contracts/themes';
import { readFileSync } from 'node:fs';
import {
  BURSTS,
  FIREWORKS_VIEW_BOX,
  LANTERN_HOOK,
  MAI_VIEW_BOX,
  MOON_VIEW_BOX,
  originIn,
} from '~/lib/theme-decor/shapes';
import { describe, expect, it } from 'vitest';
import { ThemeDecor } from './theme-decor';

const FOLDER = import.meta.dirname;
const SOURCES = [
  'theme-decor.tsx',
  'tet-decor.tsx',
  'fireworks-decor.tsx',
  'mid-autumn-decor.tsx',
  'christmas-decor.tsx',
  'falling-pieces.tsx',
];
/** Every element with an animation of its own (the CSS test below checks the list is complete). */
const ANIMATED_CLASSES = ['particle', 'burst', 'swing'];
const ANIMATED = ANIMATED_CLASSES.map((name) => `[class*="${name}"]`).join(', ');
const tokens = readFileSync(`${FOLDER}/../../styles/tokens.css`, 'utf8');
const css = readFileSync(`${FOLDER}/theme-decor.module.css`, 'utf8');

/** The declaration blocks of every @keyframes, one string per animation. */
function keyframeBodies(source: string): string[] {
  const bodies: string[] = [];
  for (const match of source.matchAll(/@keyframes\s+[\w-]+\s*\{/g)) {
    let depth = 1;
    let end = match.index + match[0].length;
    while (depth > 0 && end < source.length) {
      const char = source[end];
      if (char === '{') depth += 1;
      if (char === '}') depth -= 1;
      end += 1;
    }
    bodies.push(source.slice(match.index + match[0].length, end - 1));
  }
  return bodies;
}

describe('ThemeDecor', () => {
  it.each(THEME_KEYS)('draws %s in an aria-hidden layer without an image', (theme) => {
    const { container } = render(<ThemeDecor theme={theme} />);
    const layer = container.firstElementChild;
    expect(layer).toHaveAttribute('aria-hidden', 'true');
    expect(layer?.childElementCount).toBeGreaterThan(0);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('a, button, input, [tabindex]')).toBeNull();
  });

  it('draws something different for each theme', () => {
    const markup = THEME_KEYS.map(
      (theme) => render(<ThemeDecor theme={theme} />).container.innerHTML,
    );
    expect(new Set(markup).size).toBe(THEME_KEYS.length);
  });

  it('renders nothing without a theme', () => {
    const { container } = render(<ThemeDecor theme={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  // An animated shape makes its svg lay out again in every frame the page draws. During the load
  // those are React's frames too, and Lighthouse's speed index then waits for React's download.
  it.each(THEME_KEYS)('moves no shape inside an svg in %s', (theme) => {
    const { container } = render(<ThemeDecor theme={theme} />);
    const animated = [...container.querySelectorAll(ANIMATED)];
    expect(animated.length).toBeGreaterThan(0);
    expect(animated.filter((piece) => piece.parentElement?.closest('svg'))).toEqual([]);
  });

  it('opens each burst from its centre and swings the lantern from its hook', () => {
    const fireworks = render(<ThemeDecor theme="FIREWORKS" />).container;
    const bursts = [...fireworks.querySelectorAll<SVGElement>('[class*="burst"]')];
    expect(bursts.map((burst) => burst.style.transformOrigin)).toEqual(
      BURSTS.map((burst) => originIn(FIREWORKS_VIEW_BOX, burst.centre)),
    );
    const moon = render(<ThemeDecor theme="MID_AUTUMN" />).container;
    expect(moon.querySelector<SVGElement>('[class*="swing"]')?.style.transformOrigin).toBe(
      originIn(MOON_VIEW_BOX, LANTERN_HOOK),
    );
  });

  it('keeps its pieces few, so little is animated', () => {
    for (const theme of THEME_KEYS) {
      const { container } = render(<ThemeDecor theme={theme} />);
      const animated = container.querySelectorAll(ANIMATED);
      expect(animated.length).toBeLessThanOrEqual(12);
    }
  });
});

describe('theme-decor.module.css', () => {
  it('has no image, url() or script hook', () => {
    expect(css).not.toMatch(/url\(/);
    expect(css).not.toMatch(/background-image/);
  });

  it('never takes a click and clips what leaves the layer', () => {
    expect(css).toMatch(/\.decor\s*\{[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/\.decor\s*\{[^}]*overflow:\s*hidden/);
    expect(css).toMatch(/\.decor\s*\{[^}]*position:\s*absolute/);
  });

  it('turns off, under prefers-reduced-motion: reduce, every selector that animates', () => {
    const blockStart = css.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(blockStart).toBeGreaterThanOrEqual(0);
    const outside = css
      .slice(0, blockStart)
      .replace(/@keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
    const inside = css.slice(blockStart);
    const animated = [...outside.matchAll(/([^{}]+)\{[^{}]*\banimation\s*:/g)].map((m) =>
      (m[1] ?? '').trim(),
    );
    const classes = animated.map((selector) => /^\.(\w+)/.exec(selector)?.[1]);
    expect(new Set(classes)).toEqual(new Set(ANIMATED_CLASSES));
    expect(inside).toMatch(/animation:\s*none/);
    const disabled = inside.match(/\{\s*animation:\s*none/g) ?? [];
    expect(disabled.length).toBeGreaterThan(0);
    for (const selector of animated.flatMap((s) => s.split(',')).map((s) => s.trim())) {
      const base = selector.replace(/:nth-child\([^)]*\)/g, '');
      expect(inside, base).toContain(base);
    }
  });

  it('keeps the art in the top-end corner, small enough to stay above the lead', () => {
    expect(css).toMatch(/\.art\s*\{[^}]*inset-block-start:\s*var\(--decor-art-inset-start, 0\)/);
    expect(css).toMatch(/\.art\s*\{[^}]*inset-inline-end:\s*var\(--decor-art-inset-end, 0\)/);
    const maxBlock = Number(/--size-decor-art-max-block:\s*([\d.]+)rem/.exec(tokens)?.[1]);
    expect(maxBlock).toBeGreaterThan(0);
    // The lead starts about 104px below the hero top when a CJK title fits on one line (pill ~29 +
    // gap 8 + title ~46 + gap 16), so a drawing is at most 6.25rem (100px) tall.
    const viewBoxes = { mai: MAI_VIEW_BOX, fireworks: FIREWORKS_VIEW_BOX, moon: MOON_VIEW_BOX };
    for (const [name, viewBox] of Object.entries(viewBoxes)) {
      const size = new RegExp(
        `\\.${name}\\s*\\{[^}]*inline-size:\\s*var\\(--size-decor-${name}\\)`,
      );
      expect(css).toMatch(size);
      const token = new RegExp(`--size-decor-${name}:\\s*([\\d.]+)rem`).exec(tokens);
      const [width = 0, height = 0] = viewBox.split(' ').slice(2).map(Number);
      expect((Number(token?.[1]) * height) / width, name).toBeLessThanOrEqual(maxBlock);
    }
  });

  it('lays the svgs of one drawing over each other, without cutting a burst at its own edge', () => {
    expect(css).toMatch(/\.stack\s*\{[^}]*display:\s*grid/);
    expect(css).toMatch(/\.stack > svg\s*\{[^}]*grid-area:\s*1 \/ 1/);
    expect(css).toMatch(/\.burst\s*\{[^}]*overflow:\s*visible/);
  });

  it('hides the falling pieces where container query units are missing', () => {
    expect(css).toMatch(/@supports not \(height: 1cqh\)\s*\{\s*\.fall\s*\{\s*display:\s*none/);
  });

  it('moves only transform and opacity in every @keyframes', () => {
    const bodies = keyframeBodies(css);
    expect(bodies.length).toBeGreaterThanOrEqual(3);
    for (const body of bodies) {
      const properties = [...body.matchAll(/([a-z-]+)\s*:/g)].map((match) => match[1]);
      expect(properties.length).toBeGreaterThan(0);
      for (const property of properties) {
        expect(['transform', 'opacity']).toContain(property);
      }
    }
  });
});

describe('the decoration sources', () => {
  it.each(SOURCES)('%s is a server component', (file) => {
    const source = readFileSync(`${FOLDER}/${file}`, 'utf8');
    expect(source).not.toMatch(/['"]use client['"]/);
    expect(source).not.toMatch(/\buse(State|Effect|Ref|Layout)/);
    expect(source).not.toMatch(/<img\b/);
  });
});
