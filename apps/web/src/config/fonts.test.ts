import { describe, expect, it, vi } from 'vitest';

/** The options each face was declared with, by its CSS variable. */
const faces = vi.hoisted(() => new Map<string, Record<string, unknown>>());
vi.mock('next/font/local', () => ({
  default: (options: Record<string, unknown>) => {
    faces.set(String(options.variable), options);
    return { variable: String(options.variable) };
  },
}));

describe('the brand faces', () => {
  it('preload both subsets, so neither swaps in after the first layout', async () => {
    await import('./fonts');
    expect([...faces.keys()].sort()).toEqual(['--font-gsf-latin', '--font-gsf-vi']);
    // The Vietnamese face draws ₫ (the home page's price card, every price) and the Vietnamese
    // letters (/vi, the shop's name). Found only after the first layout, it arrived while the page
    // hydrated, and the whole page laid out again in a task that also ran script: Lighthouse's
    // simulation then put that layout after the framework's download and raised the speed index
    // above the first paint (hotfix after plan 5b).
    expect(faces.get('--font-gsf-latin')).toMatchObject({ preload: true, display: 'swap' });
    expect(faces.get('--font-gsf-vi')).toMatchObject({ preload: true, display: 'swap' });
  });
});
