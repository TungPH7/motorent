// @vitest-environment node
import { globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readCss } from '~/testing/css-blocks';

const COMPONENTS = join(import.meta.dirname, '..');

/** The folders of the components that set text on a path (a stamp's or a postmark's ring). */
const ringFolders = [
  ...new Set(
    globSync('**/*.tsx', { cwd: COMPONENTS })
      .filter((path) => !path.endsWith('.test.tsx'))
      .filter((path) => readFileSync(join(COMPONENTS, path), 'utf8').includes('<textPath'))
      .map((path) => dirname(path)),
  ),
].sort();

describe('frames with ring text', () => {
  it('are found', () => {
    expect(ringFolders).toEqual(
      expect.arrayContaining(['guide-postcards', 'licence-desk', 'rent-steps']),
    );
  });

  // Chromium lays a textPath out as a straight line when layout is forced (find in page does it)
  // inside a `content-visibility: auto` frame still off screen, and never bends it again.
  it.each(ringFolders)('%s has no content-visibility', (folder) => {
    const sheets = globSync('*.module.css', { cwd: join(COMPONENTS, folder) });
    expect(sheets.length).toBeGreaterThan(0);
    for (const sheet of sheets) {
      expect(readCss(join(COMPONENTS, folder, sheet)), sheet).not.toMatch(
        /content-visibility|contain-intrinsic/,
      );
    }
  });
});
