import { API_TOKEN_PREFIX } from '@motorent/contracts/api-tokens';

export const API_URL_VARIABLE = 'MOTORENT_API_URL';
export const API_TOKEN_VARIABLE = 'MOTORENT_API_TOKEN';

/** Hosts where the token may travel without TLS: the machine itself. */
const LOCAL_HOSTS: readonly string[] = ['localhost', '127.0.0.1', '[::1]'];

export type Environment =
  | { ok: true; baseUrl: string; token: string }
  | { ok: false; variable: string; reason: 'missing' | 'insecure' | 'malformed' };

/** The characters after the prefix: what `randomBytes(...).toString('base64url')` writes. */
const TOKEN_SECRET = /^[A-Za-z0-9_-]+$/;

/** True for a value shaped like a writer token (never echoed: it may be mistyped but is secret). */
function isTokenShaped(value: string): boolean {
  return (
    value.startsWith(API_TOKEN_PREFIX) && TOKEN_SECRET.test(value.slice(API_TOKEN_PREFIX.length))
  );
}

/** True for an https address, or an http one that points at this machine. */
function isSafeAddress(address: string): boolean {
  try {
    const url = new URL(address);
    if (url.protocol === 'https:') return true;
    return url.protocol === 'http:' && LOCAL_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}

/** The api address and the writer token, from the environment; names the first one at fault. */
export function readEnvironment(env: Record<string, string | undefined>): Environment {
  const baseUrl = env[API_URL_VARIABLE]?.trim() ?? '';
  if (baseUrl === '') return { ok: false, variable: API_URL_VARIABLE, reason: 'missing' };
  if (!isSafeAddress(baseUrl)) return { ok: false, variable: API_URL_VARIABLE, reason: 'insecure' };
  const token = env[API_TOKEN_VARIABLE]?.trim() ?? '';
  if (token === '') return { ok: false, variable: API_TOKEN_VARIABLE, reason: 'missing' };
  if (!isTokenShaped(token))
    return { ok: false, variable: API_TOKEN_VARIABLE, reason: 'malformed' };
  return { ok: true, baseUrl: baseUrl.replace(/\/+$/, ''), token };
}
