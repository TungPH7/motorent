// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { topicTiles } from './paper-tiles';

const css = readFileSync(join(import.meta.dirname, 'paper-tokens.module.css'), 'utf8');
/** The colours of a floor's tiles, in the rule that starts so. */
const tilesOf = (rule: string) =>
  [
    ...(css.split(`\n${rule} {`)[1]?.split('}')[0] ?? '').matchAll(/--paper-tile-\w+: (#\w{6});/g),
  ].map(([, colour]) => colour);
const NIGHT = ":global(:root[data-mode='dark']) ";

describe('the floors of a paper', () => {
  it('lay the law on red and the other topics on green', () => {
    expect(topicTiles('LICENCE_LAW')).toBe('red');
    expect(topicTiles('ROAD_TRIPS')).toBe('green');
    expect(topicTiles(null)).toBe('green');
  });

  it.each(['red', 'blue'])('have three colours for %s by day, and others by night', (floor) => {
    const rule = `.tokens[data-tiles='${floor}']`;
    const colours = [...tilesOf(rule), ...tilesOf(`${NIGHT}${rule}`)];
    expect(colours).toHaveLength(6);
    expect(new Set(colours).size).toBe(6);
  });
});
