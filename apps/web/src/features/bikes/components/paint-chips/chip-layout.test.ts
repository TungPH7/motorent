import { describe, expect, it } from 'vitest';
import { chipsShown, NARROW_CHIPS, restCount, WIDE_CHIPS } from './chip-layout';

const list = (count: number) => Array.from({ length: count }, (_, index) => index);

describe('chipsShown', () => {
  it('shows every bike while there is room', () => {
    expect(chipsShown(list(5), WIDE_CHIPS, 0)).toEqual([0, 1, 2, 3, 4]);
    expect(chipsShown(list(4), NARROW_CHIPS, 0)).toEqual([0, 1, 2, 3]);
    expect(chipsShown([], WIDE_CHIPS, 0)).toEqual([]);
  });

  it('leaves the last place to the rest when there are more', () => {
    expect(chipsShown(list(10), WIDE_CHIPS, 0)).toEqual([0, 1, 2, 3]);
    expect(chipsShown(list(5), NARROW_CHIPS, 0)).toEqual([0, 1, 2]);
  });

  it('always keeps the bike that is in the poster', () => {
    expect(chipsShown(list(10), WIDE_CHIPS, 7)).toEqual([0, 1, 2, 7]);
    expect(chipsShown([0, 1, 2, 7], NARROW_CHIPS, 7, 10)).toEqual([0, 1, 7]);
  });

  it('leaves out as many bikes as the last chip counts', () => {
    for (const max of [WIDE_CHIPS, NARROW_CHIPS]) {
      for (const total of [1, 4, 5, 6, 10]) {
        expect(total - chipsShown(list(total), max, 0).length).toBe(restCount(total, max));
      }
    }
  });
});
