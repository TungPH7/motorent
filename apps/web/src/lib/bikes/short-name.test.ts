import { describe, expect, it } from 'vitest';
import { shortName } from './short-name';

describe('shortName', () => {
  it.each([
    ['VinFast Evo', 'Evo'],
    ['Honda  Air Blade 125 ', 'Air Blade 125'],
    ['Vespa', 'Vespa'],
    ['', ''],
  ])('says %j as %j', (name, short) => {
    expect(shortName(name)).toBe(short);
  });
});
