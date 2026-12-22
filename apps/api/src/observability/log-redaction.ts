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
const PREVIEW_TOKEN_SEGMENT = /(\/public\/article-previews\/)[^/?#]+/i;

export const REDACTED_SEGMENT = '[redacted]';

/** The request url as it may be logged: a preview token is replaced, the rest stays. */
export function redactRequestUrl(url: string): string {
  return url.replace(PREVIEW_TOKEN_SEGMENT, `$1${REDACTED_SEGMENT}`);
}

/** The fields of pino's serialized request that preview redaction reads or replaces. */
interface SerializedRequestFields {
  url?: unknown;
  params?: unknown;
}

/**
 * Custom request serializer for pino-http. pino-http already runs pino's std request serializer
 * and hands us its result (pino-std-serializers `wrapRequestSerializer`), so this only redacts: it
 * must not serialize again, which would lose `remoteAddress` and `remotePort`.
 * For a preview request the url and the route params (Express fills them with the matched path)
 * lose the token; every other request is returned untouched.
 */
export function serializeRequest<T extends SerializedRequestFields>(serialized: T): T {
  if (typeof serialized.url === 'string' && PREVIEW_TOKEN_SEGMENT.test(serialized.url)) {
    serialized.url = redactRequestUrl(serialized.url);
    serialized.params = REDACTED_SEGMENT;
  }
  return serialized;
}
