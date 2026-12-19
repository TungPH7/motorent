import { describe, expect, it } from 'vitest';
import { ApiError } from './api-error';
import { queryRetryDelay, shouldRetryQuery } from './query-retry';

describe('shouldRetryQuery', () => {
  it('tries a failed read once more', () => {
    const error = new ApiError(500, 'UNKNOWN');
    expect(shouldRetryQuery(0, error)).toBe(true);
    expect(shouldRetryQuery(1, error)).toBe(false);
  });

  it('keeps trying a read the rate limit refused until the limit has had time to clear', () => {
    const error = new ApiError(429, 'RATE_LIMITED');
    expect(shouldRetryQuery(1, error)).toBe(true);
    expect(shouldRetryQuery(5, error)).toBe(true);
    expect(shouldRetryQuery(6, error)).toBe(false);
  });
});

describe('queryRetryDelay', () => {
  it('waits longer after each refusal of the rate limit, past its one-minute window in all', () => {
    const error = new ApiError(429, 'RATE_LIMITED');
    const delays = [0, 1, 2, 3, 4, 5].map((attempt) => queryRetryDelay(attempt, error));
    expect(delays).toEqual([2_000, 4_000, 8_000, 16_000, 16_000, 16_000]);
    expect(delays.reduce((sum, delay) => sum + delay, 0)).toBeGreaterThan(60_000);
  });

  it('retries any other failure after a second', () => {
    expect(queryRetryDelay(0, new ApiError(0, 'NETWORK'))).toBe(1_000);
  });
});
