import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type * as ReactDom from 'react-dom';
import { preload } from 'react-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { preloadFaces } from './fonts';
import { locales } from './i18n';

/** The options the Latin face was declared with. */
const latin = vi.hoisted(() => ({ options: {} }));
vi.mock('next/font/local', () => ({
  default: (options: Record<string, unknown>) => {
    latin.options = options;
    return { variable: String(options.variable) };
  },
}));
vi.mock('react-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof ReactDom>()),
  preload: vi.fn(),
}));

const css = readFileSync(join(import.meta.dirname, '../styles/fonts.css'), 'utf8');

describe('the brand faces', () => {
  beforeEach(() => {
    vi.mocked(preload).mockClear();
  });

  it('preload the Latin one on every page', () => {
    expect(latin.options).toMatchObject({ preload: true, display: 'swap' });
  });

  it('preload the Vietnamese one on Vietnamese pages, so it never swaps in after the first layout', () => {
    // Found only after the first layout, it arrived while the page hydrated, and the whole page
    // laid out again in a task that also ran script: Lighthouse's simulation then put that layout
    // after the framework's download and raised the speed index above the first paint (hotfix
    // after plan 5b).
    preloadFaces('vi');
    expect(preload).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(/google-sans-flex-vietnamese.*\.woff2$/),
      { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
    );
  });

  it.each(locales.filter((locale) => locale !== 'vi'))(
    'leave the Vietnamese one out of the first load of /%s, which has none of its letters',
    (locale) => {
      preloadFaces(locale);
      expect(preload).not.toHaveBeenCalled();
    },
  );

  it('never ask the Vietnamese one for the dong sign, which it does not have', () => {
    expect(css).toContain('unicode-range:');
    expect(/unicode-range:([^;]*);/.exec(css)?.[1]).not.toMatch(/20AB/i);
    expect(css).toContain('font-display: swap;');
  });
});
