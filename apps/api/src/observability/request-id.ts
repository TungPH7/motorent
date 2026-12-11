import { randomUUID } from 'node:crypto';

/**
 * Correlation id of a request: the incoming `x-request-id` (from a proxy or client) when there is one,
 * otherwise a new UUID. Used as pino's `genReqId`, so every log line of a request carries the same id.
 */
export function resolveRequestId(header: string | string[] | undefined): string {
  if (Array.isArray(header)) {
    return header[0] ?? randomUUID();
  }
  return header ?? randomUUID();
}
