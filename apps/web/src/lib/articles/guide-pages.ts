/** How many guides a page of a guide list holds. */
export const GUIDES_PER_PAGE = 12;

/** A page's number as its address writes it: no sign, no leading zero, no fraction. */
const PAGE_NUMBER = /^[1-9]\d*$/;

/** The page an address names (`/guides/page/2`); null for anything but a whole number from 1. */
export function pageNumber(segment: string): number | null {
  return PAGE_NUMBER.test(segment) ? Number(segment) : null;
}

/** How many pages a list of so many guides fills. */
export function pageCount(guides: number): number {
  return Math.ceil(guides / GUIDES_PER_PAGE);
}

/**
 * One page of a list, in the list's order, with the number of pages; the first page is 1. Null when
 * there is no such page, so an empty list has none at all.
 */
export function guidePage<T>(
  entries: readonly T[],
  page: number,
): { items: T[]; page: number; pages: number } | null {
  const pages = pageCount(entries.length);
  if (!Number.isInteger(page) || page < 1 || page > pages) return null;
  const start = (page - 1) * GUIDES_PER_PAGE;
  return { items: entries.slice(start, start + GUIDES_PER_PAGE), page, pages };
}
