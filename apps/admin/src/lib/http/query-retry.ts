import { ApiError } from './api-error';

const TOO_MANY_REQUESTS = 429;
/** Any failed read gets one more try, as before. */
const PLAIN_RETRIES = 1;
const PLAIN_DELAY_MS = 1_000;
/**
 * The api's rate limit counts a minute per address, and staff in one shop share one: a burst of photos
 * can use it up. Six tries over 62 s outlast that minute, so the page shows what was sent instead
 * of giving up with stale data.
 */
const RATE_LIMITED_RETRIES = 6;
const RATE_LIMITED_FIRST_DELAY_MS = 2_000;
const RATE_LIMITED_MAX_DELAY_MS = 16_000;

const isRateLimited = (error: unknown) =>
  error instanceof ApiError && error.status === TOO_MANY_REQUESTS;

/** React Query's `retry` for reads: `failureCount` failures so far. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  return failureCount < (isRateLimited(error) ? RATE_LIMITED_RETRIES : PLAIN_RETRIES);
}

/** React Query's `retryDelay` for reads: `attempt` counts from 0. */
export function queryRetryDelay(attempt: number, error: unknown): number {
  if (!isRateLimited(error)) return PLAIN_DELAY_MS;
  return Math.min(RATE_LIMITED_FIRST_DELAY_MS * 2 ** attempt, RATE_LIMITED_MAX_DELAY_MS);
}
