// @vitest-environment node
import { globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(import.meta.dirname, '..');
const IMPORT = /import (\w+) from '([^']+\.module\.css)'/g;

/** The classes a module declares: its selectors, without comments, declarations and strings. */
function classesOf(path: string): Set<string> {
  const css = readFileSync(path, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/'[^']*'|"[^"]*"/g, '');
  const selectors = [...css.matchAll(/([^{};]*)\{/g)].map(([, selector = '']) => selector);
  return new Set(
    selectors
      .filter((selector) => !selector.trim().startsWith('@'))
      .flatMap((selector) => [...selector.matchAll(/\.([a-zA-Z_][\w-]*)/g)])
      .map(([, name = '']) => name),
  );
}

/** Each `styles.name` of a component whose module has no such class: React would print "undefined". */
function missingClasses(file: string): string[] {
  const code = readFileSync(join(SRC, file), 'utf8');
  return [...code.matchAll(IMPORT)].flatMap(([, name = '', from = '']) => {
    const path = from.startsWith('~/') ? join(SRC, from.slice(2)) : join(SRC, dirname(file), from);
    const classes = classesOf(path);
    return [...code.replace(IMPORT, '').matchAll(new RegExp(`(?<![\\w.])${name}\\.(\\w+)`, 'g'))]
      .map(([, used = '']) => used)
      .filter((used) => !classes.has(used))
      .map((used) => `${file}: ${name}.${used}`);
  });
}

describe('the classes of the CSS modules', () => {
  it('exist wherever a component names one', () => {
    const files = globSync('**/*.tsx', { cwd: SRC })
      .map((path) => path.replaceAll('\\', '/'))
      .filter((path) => !path.endsWith('.test.tsx'));
    expect(files.length).toBeGreaterThan(0);
    expect(files.flatMap(missingClasses)).toEqual([]);
  });
});
