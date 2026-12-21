const BASE = 'http://site.invalid';
/** Tab, CR and LF are stripped by browsers inside a Location header; the rest are never a path. */
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

/**
 * `path` when it stays on this site, else `fallback`. For redirects to a path a request names.
 * It must start with "/" and, parsed the way a browser does (backslashes as slashes, tabs and
 * newlines dropped), still be on this site; the result is the parsed path, query and hash.
 */
export function safeSitePath(path: string | null, fallback: string): string {
  if (!path || !path.startsWith('/') || CONTROL_CHARACTERS.test(path)) return fallback;
  let url: URL;
  try {
    url = new URL(path, BASE);
  } catch {
    return fallback;
  }
  if (url.origin !== BASE || !url.pathname.startsWith('/') || url.pathname.startsWith('//')) {
    return fallback;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}
