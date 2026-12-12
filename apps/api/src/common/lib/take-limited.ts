/**
 * A list read one row past its limit, cut back to the limit: the extra row only says that more
 * rows matched, so the screen can ask for narrower filters.
 */
export function takeLimited<T>(
  rows: readonly T[],
  limit: number,
): { data: T[]; truncated: boolean } {
  return { data: rows.slice(0, limit), truncated: rows.length > limit };
}
