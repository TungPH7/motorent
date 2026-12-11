/** Short-lived access token cookie, sent with every api request. */
export const ACCESS_COOKIE = 'mr_at';
/** Refresh token cookie, sent only to the auth endpoints. */
export const REFRESH_COOKIE = 'mr_rt';

export const ACCESS_COOKIE_PATH = '/api';
export const REFRESH_COOKIE_PATH = '/api/v1/auth';

/** Sign-in attempts allowed per client IP per minute (brute-force guard, OWASP ASVS 2.2.1). */
export const LOGIN_THROTTLE = { default: { limit: 5, ttl: 60_000 } } as const;
