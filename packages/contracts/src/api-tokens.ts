import { z } from 'zod';
import { timestampSchema } from './dates.js';
import { entityIdSchema } from './ids.js';

/** Every writer token starts with this; the api only treats a bearer value that does as a token. */
export const API_TOKEN_PREFIX = 'mrw_';

/** How many leading characters of a token the owner sees to tell tokens apart (`mrw_` + 4). */
export const API_TOKEN_SHOWN_PREFIX_LENGTH = 8;

export const API_TOKEN_NAME_MAX = 60;

/** Unrevoked tokens one writer account may hold at once. */
export const API_TOKENS_PER_USER_MAX = 5;

export const createApiTokenRequestSchema = z.strictObject({
  name: z.string().trim().min(1).max(API_TOKEN_NAME_MAX),
});
export type CreateApiTokenRequest = z.infer<typeof createApiTokenRequestSchema>;

/** A token as listed: never the secret itself. */
export const apiTokenSchema = z.object({
  id: entityIdSchema,
  name: z.string(),
  prefix: z.string(),
  createdAt: timestampSchema,
  lastUsedAt: timestampSchema.nullable(),
  revokedAt: timestampSchema.nullable(),
  createdByName: z.string(),
});
export type ApiToken = z.infer<typeof apiTokenSchema>;

/** The answer to creating a token: the only time `token` is ever sent. */
export const createdApiTokenSchema = apiTokenSchema.extend({ token: z.string() });
export type CreatedApiToken = z.infer<typeof createdApiTokenSchema>;

/** A writer's tokens, newest first. */
export const apiTokenListSchema = z.object({ data: z.array(apiTokenSchema) });
export type ApiTokenList = z.infer<typeof apiTokenListSchema>;
