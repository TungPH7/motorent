/** How many guides a page of a guide list holds. */
export const GUIDES_PER_PAGE = 12;

/**
 * One page of a list, in the list's order, with the number of pages; the first page is 1. Null when
 * there is no such page, so an empty list has none at all.
 */
export function guidePage<T>(
  entries: readonly T[],
  page: number,
): { items: T[]; page: number; pages: number } | null {
  const pages = Math.ceil(entries.length / GUIDES_PER_PAGE);
  if (!Number.isInteger(page) || page < 1 || page > pages) return null;
  const start = (page - 1) * GUIDES_PER_PAGE;
  return { items: entries.slice(start, start + GUIDES_PER_PAGE), page, pages };
}
