import { articleLocaleSchema } from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

/** Label that keeps a preview key apart from every other use of the access secret. */
export const PREVIEW_KEY_LABEL = 'article-preview';

const payloadSchema = z.object({
  articleId: z.string().min(1),
  locale: articleLocaleSchema,
  /** Epoch milliseconds. */
  exp: z.number().finite(),
});

export interface PreviewClaims {
  articleId: string;
  locale: SiteLocale;
  expiresAt: Date;
}

/** The key tokens are signed with: derived from the access secret, so no new variable is needed. */
export function derivePreviewKey(accessSecret: string): Buffer {
  return createHmac('sha256', accessSecret).update(PREVIEW_KEY_LABEL).digest();
}

function sign(payload: string, accessSecret: string): Buffer {
  return createHmac('sha256', derivePreviewKey(accessSecret)).update(payload).digest();
}

/** `base64url(JSON).base64url(HMAC-SHA256)`: A1 hands it back to A3, which checks it. */
export function signPreviewToken(claims: PreviewClaims, accessSecret: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      articleId: claims.articleId,
      locale: claims.locale,
      exp: claims.expiresAt.getTime(),
    }),
  ).toString('base64url');
  return `${payload}.${sign(payload, accessSecret).toString('base64url')}`;
}

/** The article and language a valid, unexpired token opens; null for anything else. */
export function verifyPreviewToken(
  token: string,
  accessSecret: string,
  now: Date,
): { articleId: string; locale: SiteLocale } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload = '', signature = ''] = parts;
  const given = Buffer.from(signature, 'base64url');
  const expected = sign(payload, accessSecret);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const claims = payloadSchema.safeParse(
      JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')),
    );
    if (!claims.success || claims.data.exp <= now.getTime()) return null;
    return { articleId: claims.data.articleId, locale: claims.data.locale };
  } catch {
    return null;
  }
}
