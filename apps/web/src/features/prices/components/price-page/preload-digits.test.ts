import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const DIGITS_FILE = 'google-sans-flex-sign-digits.woff2';
const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8');

describe('the digits of the leaves', () => {
  it('come from the file the stylesheet names, so they are downloaded once', () => {
    expect(read('price-tokens.module.css')).toContain(`fonts/${DIGITS_FILE}`);
    expect(read('preload-digits.ts')).toContain(`fonts/${DIGITS_FILE}`);
  });
});
