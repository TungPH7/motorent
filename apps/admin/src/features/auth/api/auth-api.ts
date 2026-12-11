import { sessionUserSchema, type LoginRequest, type SessionUser } from '@motorent/contracts/auth';
import { apiFetch } from '~/lib/http/api-client';

export const authApi = {
  me: (): Promise<SessionUser> => apiFetch('/auth/me', { schema: sessionUserSchema }),
  login: (body: LoginRequest): Promise<SessionUser> =>
    apiFetch('/auth/login', { method: 'POST', body, schema: sessionUserSchema }),
  logout: (): Promise<void> => apiFetch('/auth/logout', { method: 'POST' }),
};
