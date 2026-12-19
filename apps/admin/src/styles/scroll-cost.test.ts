import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(import.meta.dirname, '..');
const sheets = globSync('**/*.css', { cwd: SRC }).map(
  (path) => [path.replaceAll('\\', '/'), readFileSync(`${SRC}/${path}`, 'utf8')] as const,
);

/**
 * A backdrop blur is redone on every frame while content moves behind it, and a phone pays for it
 * at its full resolution: it scrolled with a lag when every card and row had one. Only what floats
 * over moving content keeps it: the top bar, the dock, its menu, a dialog, the sign-in panel.
 */
const BLUR_ALLOWED = [
  'components/layout/app-shell/app-shell.module.css',
  'components/ui/dialog/dialog.module.css',
  'features/auth/components/login-page/login-page.module.css',
];

const usesOf = (property: RegExp) =>
  sheets
    .filter(([, css]) => property.test(css.replace(/\/\*[\s\S]*?\*\//g, '')))
    .map(([path]) => path)
    .sort();

describe('scrolling cost', () => {
  it('keeps backdrop blur to what floats over moving content', () => {
    expect(usesOf(/(^|[^-])backdrop-filter\s*:/m)).toEqual([...BLUR_ALLOWED].sort());
  });

  it('never fixes a background to the viewport, which repaints the screen on each frame', () => {
    expect(usesOf(/background-attachment\s*:\s*fixed/)).toEqual([]);
  });
});
