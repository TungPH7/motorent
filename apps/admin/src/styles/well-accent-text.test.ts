import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const featuresDir = join(import.meta.dirname, '../features');

function rule(file: string, selector: string): string {
  const css = readFileSync(join(featuresDir, file), 'utf8');
  const start = css.indexOf(`\n${selector} {`);
  return start === -1 ? '' : css.slice(start, css.indexOf('}', start));
}

describe('accent text inside a well row', () => {
  const cases = [
    ['home/components/today-lists/today-lists.module.css', '.action'],
    ['revenue/components/adjustments-list/adjustments-list.module.css', '.link'],
  ] as const;

  for (const [file, selector] of cases) {
    it(`${file} ${selector} uses the well token`, () => {
      const css = readFileSync(join(featuresDir, file), 'utf8');
      expect(css).toMatch(/\.row \{[^}]*background: var\(--color-well\)/);
      const text = rule(file, selector);
      expect(text).toContain('color: var(--accent-text-well);');
      expect(text).not.toMatch(/var\(--accent-text\)/);
    });
  }
});
