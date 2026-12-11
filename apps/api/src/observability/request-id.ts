import { randomUUID } from 'node:crypto';

/**
 * Correlation id cho mỗi request: ưu tiên header `x-request-id` sẵn có (từ
 * gateway/proxy/client), nếu không thì sinh UUID mới. Dùng cho pino `genReqId`
 * để mọi log-line của cùng một request đều gắn cùng id (dễ trace).
 */
export function resolveRequestId(header: string | string[] | undefined): string {
  if (Array.isArray(header)) {
    return header[0] ?? randomUUID();
  }
  return header ?? randomUUID();
}
