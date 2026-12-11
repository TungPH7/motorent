/**
 * Paths pino removes from every log line (spec §6.8): credentials and session tokens, in requests
 * and in responses (pino-http logs the response headers, including Set-Cookie).
 */
export const LOG_REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.body.password',
  'req.body.token',
  'res.headers["set-cookie"]',
];
