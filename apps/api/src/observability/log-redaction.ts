import { stdSerializers } from 'pino';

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

/** The path segment that carries a preview token; the token opens a draft, so it is never logged. */
const PREVIEW_TOKEN_SEGMENT = /(\/public\/article-previews\/)[^/?#]+/;

export const REDACTED_SEGMENT = '[redacted]';

/** The request url as it may be logged: a preview token is replaced, the rest stays. */
export function redactRequestUrl(url: string): string {
  return url.replace(PREVIEW_TOKEN_SEGMENT, `$1${REDACTED_SEGMENT}`);
}

/** pino's request serializer with the url redacted. */
export function serializeRequest(req: unknown): unknown {
  const serialized = stdSerializers.req(req as Parameters<typeof stdSerializers.req>[0]);
  return { ...serialized, url: redactRequestUrl(serialized.url) };
}
