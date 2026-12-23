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

export const REDACTED_SEGMENT = '[redacted]';

/**
 * How many times a path segment is percent-decoded before it is compared: Express decodes once, a
 * proxy in front may decode again, and three rounds read a name encoded three times. The bound
 * keeps the cost linear: this runs on every logged request, and a crafted `%2525…` segment would
 * otherwise take one round per two characters.
 */
const MAX_DECODE_ROUNDS = 3;

/**
 * The text percent-decoded until it stops changing or the rounds run out, lower-cased. A malformed
 * escape stops the decoding where it is.
 */
function decoded(text: string): string {
  let current = text;
  for (let round = 0; round < MAX_DECODE_ROUNDS; round += 1) {
    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      break;
    }
    if (next === current) break;
    current = next;
  }
  return current.toLowerCase();
}

function mentionsPreview(text: string): boolean {
  return decoded(text).includes(PREVIEW_SEGMENT);
}

/** The url split where its query (or fragment) starts. */
function splitPath(url: string): { path: string; rest: string } {
  const end = url.search(/[?#]/);
  return end === -1 ? { path: url, rest: '' } : { path: url.slice(0, end), rest: url.slice(end) };
}

/**
 * The request url as it may be logged. Only the path is read: from the first segment that names
 * the preview route once decoded, in any case and percent-encoded up to three times, the path
 * becomes `article-previews/[redacted]`. Express does not route `//`, `/./` or an encoded name,
 * but the target is still logged, so this does not depend on the target being well formed. The
 * segments before it and the query stay as they came.
 */
export function redactRequestUrl(url: string): string {
  const { path, rest } = splitPath(url);
  const segments = path.split('/');
  const at = segments.findIndex(mentionsPreview);
  if (at === -1) return url;
  return `${[...segments.slice(0, at), PREVIEW_SEGMENT, REDACTED_SEGMENT].join('/')}${rest}`;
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
 * A request is a preview request when a segment of its path (each read on its own, as
 * `redactRequestUrl` reads it, so a malformed escape elsewhere hides nothing) or its decoded route
 * params (Express fills them with the matched path) name the preview segment: then the url loses
 * what follows the segment and the params are replaced. Every other request, a query naming the
 * segment included, is returned untouched. A segment that only contains the name, such as a slug
 * `how-article-previews-work`, counts too: losing that path in the log is the safe side.
 */
export function serializeRequest<T extends SerializedRequestFields>(
  serialized: T,
): T | (Omit<T, 'params'> & { params: RedactedParams }) {
  const url = typeof serialized.url === 'string' ? serialized.url : '';
  const redactedUrl = redactRequestUrl(url);
  const paramsText = serialized.params === undefined ? '' : JSON.stringify(serialized.params);
  if (redactedUrl === url && !mentionsPreview(paramsText)) return serialized;
  return { ...serialized, url: redactedUrl, params: { redacted: true } };
}
