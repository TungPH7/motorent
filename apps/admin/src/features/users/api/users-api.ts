import {
  userListResponseSchema,
  userSummarySchema,
  type CreateUserRequest,
  type UpdateUserRequest,
  type UserListResponse,
  type UserSummary,
} from '@motorent/contracts/users';
import { apiFetch } from '~/lib/http/api-client';

export const usersApi = {
  list: (): Promise<UserListResponse> => apiFetch('/users', { schema: userListResponseSchema }),
  create: (body: CreateUserRequest): Promise<UserSummary> =>
    apiFetch('/users', { method: 'POST', body, schema: userSummarySchema }),
  update: (id: string, body: UpdateUserRequest): Promise<UserSummary> =>
    apiFetch(`/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body,
      schema: userSummarySchema,
    }),
  resetPassword: (id: string, password: string): Promise<void> =>
    apiFetch(`/users/${encodeURIComponent(id)}/password`, { method: 'POST', body: { password } }),
};
