import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(import.meta.dirname, '..');
const sheets = globSync('**/*.module.css', { cwd: SRC }).map(
  (path) => [path, readFileSync(`${SRC}/${path}`, 'utf8')] as const,
);

/** Lengths, durations and colours belong in tokens.css. */
const RAW_VALUE = /\b\d+(\.\d+)?(px|rem|em|ms|s|vh|vw)\b|#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i;

/** Places a token cannot go, each with its reason. */
const ALLOWED = [
  /^@media\b/, // custom properties do not work in media queries
  /max\(16px,/, // 16px is the size below which iOS zooms into a field
];

describe('CSS modules', () => {
  it('use tokens for every length, duration and colour', () => {
    expect(sheets.length).toBeGreaterThan(10);
    const offenders = sheets.flatMap(([path, css]) =>
      css
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => RAW_VALUE.test(line) && !ALLOWED.some((rule) => rule.test(line)))
        .map((line) => `${path}: ${line}`),
    );
    expect(offenders).toEqual([]);
  });
});
