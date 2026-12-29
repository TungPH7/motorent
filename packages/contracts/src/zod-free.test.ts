import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** The packages a module loads when it runs, through every file of ours it imports. */
function packagesOf(file: string, seen = new Set<string>()): string[] {
  if (seen.has(file)) return [];
  seen.add(file);
  const source = readFileSync(join(import.meta.dirname, file), 'utf8');
  const loaded = [...source.matchAll(/^(?:import|export) (?!type )[^;]*?from '([^']+)'/gm)];
  return loaded.flatMap(([, from = '']) =>
    from.startsWith('./') ? packagesOf(from.slice(2).replace(/\.js$/, '.ts'), seen) : [from],
  );
}

describe('the modules the browser counts prices with', () => {
  it.each(['pricing.ts', 'rounding.ts', 'estimate-currency.ts'])(
    '%s loads no package, so a page never downloads zod for it',
    (file) => {
      expect(packagesOf(file)).toEqual([]);
    },
  );

  it('would find zod', () => {
    expect(packagesOf('contracts.ts')).toContain('zod');
  });
});
