import { render } from '@testing-library/react';
import { THEME_KEYS } from '@motorent/contracts/themes';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ThemeDecor } from './theme-decor';

const FOLDER = import.meta.dirname;
const SOURCES = [
  'theme-decor.tsx',
  'tet-decor.tsx',
  'fireworks-decor.tsx',
  'mid-autumn-decor.tsx',
  'christmas-decor.tsx',
];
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
  it.each(THEME_KEYS)('draws %s in an aria-hidden layer with an svg and no image', (theme) => {
    const { container } = render(<ThemeDecor theme={theme} />);
    const layer = container.firstElementChild;
    expect(layer).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('svg')).not.toBeNull();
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

  it('keeps its pieces few, so little is animated', () => {
    for (const theme of THEME_KEYS) {
      const { container } = render(<ThemeDecor theme={theme} />);
      const animated = container.querySelectorAll(
        '[class*="particle"], [class*="burst"], [class*="swing"]',
      );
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

  it('turns every animation off under prefers-reduced-motion: reduce', () => {
    const block = /@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*)\}\s*$/.exec(css);
    expect(block).not.toBeNull();
    expect(block?.[1]).toMatch(/animation:\s*none/);
    for (const name of ['.particle', '.burst', '.swing']) {
      expect(block?.[1]).toContain(name);
    }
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
