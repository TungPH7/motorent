/** Path prefix of every versioned api route, as the browser sees it. */
export const API_PREFIX = '/api/v1';

/**
 * Custom header every state-changing request must carry (OWASP CSRF cheat sheet,
 * "custom request headers"). A cross-site form cannot set it.
 */
export const CSRF_HEADER = 'x-csrf-guard';

export const CSRF_HEADER_VALUE = '1';
