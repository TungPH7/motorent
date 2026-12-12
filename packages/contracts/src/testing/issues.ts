import type { z } from 'zod';

export interface IssueAt {
  path: string;
  key: string;
}

/** Each custom issue as `path` (dot-joined) and the `params.key` the UI translates. */
export function issuesOf(result: z.ZodSafeParseResult<unknown>): IssueAt[] {
  if (result.success) return [];
  return result.error.issues.flatMap((issue) => {
    const key = (issue as { params?: { key?: unknown } }).params?.key;
    return typeof key === 'string' ? [{ path: issue.path.join('.'), key }] : [];
  });
}
