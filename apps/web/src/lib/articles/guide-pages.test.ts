import { describe, expect, it } from 'vitest';
import { GUIDES_PER_PAGE, guidePage, pageCount, pageNumber } from './guide-pages';

const numbers = (count: number): number[] => Array.from({ length: count }, (_, index) => index);

describe('guidePage', () => {
  it('holds twelve guides a page', () => {
    expect(GUIDES_PER_PAGE).toBe(12);
  });

  it('cuts the list into pages in its order, losing and repeating nothing', () => {
    const entries = numbers(25);

    expect(guidePage(entries, 1)).toEqual({ items: entries.slice(0, 12), page: 1, pages: 3 });
    expect(guidePage(entries, 2)).toEqual({ items: entries.slice(12, 24), page: 2, pages: 3 });
    expect(guidePage(entries, 3)).toEqual({ items: [24], page: 3, pages: 3 });
    expect(entries).toEqual(numbers(25));
  });

  it.each([
    [1, 1],
    [12, 1],
    [13, 2],
    [24, 2],
  ])('puts %i guides on %i page(s)', (count, pages) => {
    expect(guidePage(numbers(count), 1)?.pages).toBe(pages);
  });

  it.each([0, -1, 1.5, 3, Number.NaN, Number.POSITIVE_INFINITY])('has no page %s', (page) => {
    expect(guidePage(numbers(13), page)).toBeNull();
  });

  it('has no page at all without guides', () => {
    expect(guidePage([], 1)).toBeNull();
  });
});

describe('pageNumber', () => {
  it('reads a whole number from 1 up, written the one way', () => {
    expect(pageNumber('1')).toBe(1);
    expect(pageNumber('2')).toBe(2);
    expect(pageNumber('10')).toBe(10);
  });

  it.each(['', '0', '02', '-1', '+1', '1.5', '1e1', '0x2', ' 2', '２', 'x'])(
    'knows no page "%s"',
    (segment) => {
      expect(pageNumber(segment)).toBeNull();
    },
  );
});

describe('pageCount', () => {
  it('is how many pages of twelve a list fills', () => {
    expect([0, 1, 12, 13, 24, 25].map(pageCount)).toEqual([0, 1, 1, 2, 2, 3]);
  });
});
