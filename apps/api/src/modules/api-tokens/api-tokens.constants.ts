/** `lastUsedAt` of a token is written at most this often, so a busy tool does not write on every request. */
export const API_TOKEN_TOUCH_INTERVAL_MS = 60_000;

/** Random bytes behind the `mrw_` prefix of a new token (256 bits). */
export const API_TOKEN_SECRET_BYTES = 32;
