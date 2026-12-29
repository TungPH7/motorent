import { describe, expect, it } from 'vitest';
import { GUIDES_PER_PAGE, guidePage } from './guide-pages';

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
