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

/** The path segment that names the preview route; what follows it is the token. */
const PREVIEW_SEGMENT = 'article-previews';

/**
 * The preview segment (a percent-encoded hyphen too, any case) and everything after it up to the
 * query: Express treats `//`, `/./` and the like as no match, but the target is still logged, so the
 * redaction does not depend on the target being well formed.
 */
const PREVIEW_TOKEN_SEGMENT = /(article(?:-|%2d)previews)(?=\/|%2f|\?|#|$)(?:(?:\/|%2f)[^?#]*)?/i;

export const REDACTED_SEGMENT = '[redacted]';

function decoded(text: string): string {
  try {
    return decodeURIComponent(text).toLowerCase();
  } catch {
    return text.toLowerCase();
  }
}

function mentionsPreview(text: string): boolean {
  return decoded(text).includes(PREVIEW_SEGMENT);
}

/**
 * The request url as it may be logged: what follows the preview segment is replaced, the rest
 * stays. A target that names the segment only after decoding loses its whole path.
 */
export function redactRequestUrl(url: string): string {
  const replaced = url.replace(PREVIEW_TOKEN_SEGMENT, `$1/${REDACTED_SEGMENT}`);
  if (replaced !== url || !mentionsPreview(url.split(/[?#]/, 1)[0] ?? '')) return replaced;
  return `/${REDACTED_SEGMENT}${url.slice((url.split(/[?#]/, 1)[0] ?? '').length)}`;
}

/** What replaces the route params of a preview request. */
export interface RedactedParams {
  redacted: true;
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
 * A request is a preview request when its url, or its decoded route params (Express fills them
 * with the matched path), name the preview segment: then the url loses what follows the segment and
 * the params are replaced. Every other request is returned untouched.
 */
export function serializeRequest<T extends SerializedRequestFields>(
  serialized: T,
): T | (Omit<T, 'params'> & { params: RedactedParams }) {
  const url = typeof serialized.url === 'string' ? serialized.url : '';
  const paramsText = serialized.params === undefined ? '' : JSON.stringify(serialized.params);
  if (!mentionsPreview(url) && !mentionsPreview(paramsText)) return serialized;
  return { ...serialized, url: redactRequestUrl(url), params: { redacted: true } };
}
