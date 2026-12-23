import {
  apiTokenListSchema,
  apiTokenSchema,
  createdApiTokenSchema,
  type ApiToken,
  type ApiTokenList,
  type CreateApiTokenRequest,
  type CreatedApiToken,
} from '@motorent/contracts/api-tokens';
import { apiFetch } from '~/lib/http/api-client';

const tokensPath = (userId: string) => `/users/${encodeURIComponent(userId)}/tokens`;

/** A writer's API tokens (owner only). Only `create` ever returns the secret. */
export const apiTokensApi = {
  list: (userId: string): Promise<ApiTokenList> =>
    apiFetch(tokensPath(userId), { schema: apiTokenListSchema }),
  create: (userId: string, body: CreateApiTokenRequest): Promise<CreatedApiToken> =>
    apiFetch(tokensPath(userId), { method: 'POST', body, schema: createdApiTokenSchema }),
  revoke: (userId: string, tokenId: string): Promise<ApiToken> =>
    apiFetch(`${tokensPath(userId)}/${encodeURIComponent(tokenId)}/revoke`, {
      method: 'POST',
      schema: apiTokenSchema,
    }),
};
