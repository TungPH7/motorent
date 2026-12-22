import 'server-only';
import type { z } from 'zod';
import { serverEnv } from '~/config/env/server-env';

/** The page waits no longer for the api: past this it renders with the last good data. */
export const API_TIMEOUT_MS = 2_000;

/** The api could not answer usefully: down, slow, rate limited, or an answer of the wrong shape. */
export class ApiUnavailableError extends Error {
  constructor(path: string, reason: string) {
    super(`Public api ${path} unavailable: ${reason}`);
    this.name = 'ApiUnavailableError';
  }
}

/** The api answered 404: the thing asked for is not there (an unavailable answer, but a settled one). */
export class ApiNotFoundError extends ApiUnavailableError {
  constructor(path: string) {
    super(path, 'HTTP 404');
    this.name = 'ApiNotFoundError';
  }
}

/** One read of the public api (no sign-in), checked against the contracts' schema. */
export async function fetchPublic<T>(
  path: string,
  schema: z.ZodType<T>,
  { timeoutMs = API_TIMEOUT_MS }: { timeoutMs?: number } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${serverEnv().API_URL}/api/v1/public${path}`, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { accept: 'application/json' },
      cache: 'no-store',
    });
  } catch (error) {
    throw new ApiUnavailableError(path, error instanceof Error ? error.message : String(error));
  }
  if (response.status === 404) throw new ApiNotFoundError(path);
  if (!response.ok) throw new ApiUnavailableError(path, `HTTP ${response.status}`);
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ApiUnavailableError(path, 'not JSON');
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiUnavailableError(path, 'unexpected shape');
  return parsed.data;
}
