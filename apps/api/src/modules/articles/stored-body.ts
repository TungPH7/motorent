import { articleBodySchema, type ArticleBody } from '@motorent/contracts/article-body';

/**
 * Reads a body stored as JSON. `null` when it no longer matches the schema (an old draft, a schema
 * change): callers answer with a stable code instead of letting a validation error escape.
 */
export function parseStoredBody(raw: unknown): ArticleBody | null {
  const parsed = articleBodySchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}
