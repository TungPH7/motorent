import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { articleBodySchema } from './article-body.js';

const TESTING_DIR = join(import.meta.dirname, 'testing');
const RELEASED = readdirSync(TESTING_DIR).filter((name) => /^article-body-.+\.json$/.test(name));

describe('released article bodies', () => {
  it('has at least one released body', () => {
    expect(RELEASED.length).toBeGreaterThan(0);
  });

  it.each(RELEASED)('every released body still parses unchanged: %s', (name) => {
    const file: unknown = JSON.parse(readFileSync(join(TESTING_DIR, name), 'utf8'));
    expect(articleBodySchema.parse(file)).toEqual(file);
  });

  it('keeps every block of 2026-12 verbatim at the start of 2026-12b', () => {
    const read = (name: string) => {
      const file: unknown = JSON.parse(readFileSync(join(TESTING_DIR, name), 'utf8'));
      return articleBodySchema.parse(file).content;
    };
    const old = read('article-body-2026-12.json');
    expect(read('article-body-2026-12b.json').slice(0, old.length)).toEqual(old);
  });
});
