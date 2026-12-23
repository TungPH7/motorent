import { API_TOKEN_PREFIX } from '@motorent/contracts/api-tokens';

const BEARER_SCHEME = 'Bearer ';

/**
 * The writer API token in an `Authorization` header, or null when the header is absent or holds
 * anything else (then the request is judged by its cookies as before).
 */
export function readApiToken(header: string | undefined): string | null {
  if (header === undefined || !header.startsWith(BEARER_SCHEME)) return null;
  const value = header.slice(BEARER_SCHEME.length).trim();
  return value.startsWith(API_TOKEN_PREFIX) ? value : null;
}
