/**
 * `path` when it stays on this site (starts with "/", but not "//" or "/\", which browsers read as
 * another host), else `fallback`. For redirects to a path a request names.
 */
export function safeSitePath(path: string | null, fallback: string): string {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) {
    return fallback;
  }
  return path;
}
