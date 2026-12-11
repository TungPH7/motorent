/**
 * The `?next` target after sign-in, only if it stays on this site: a path starting with one "/"
 * (not "//host" or "/\host", which browsers treat as another origin). Anything else becomes "/".
 */
export function safeNextPath(next: string | null): string {
  if (next === null || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return '/';
  }
  return next;
}
