import { API_TOKEN_PREFIX } from '@motorent/contracts/api-tokens';

/** The scheme name is case-insensitive (RFC 9110 §11.1). */
const BEARER_SCHEME = /^bearer\s+/i;

/**
 * The writer API token in an `Authorization` header, or null when the header is absent or holds
 * anything else (then the request is judged by its cookies as before).
 */
export function readApiToken(header: string | undefined): string | null {
  if (header === undefined || !BEARER_SCHEME.test(header)) return null;
  const value = header.replace(BEARER_SCHEME, '').trim();
  return value.startsWith(API_TOKEN_PREFIX) ? value : null;
}
