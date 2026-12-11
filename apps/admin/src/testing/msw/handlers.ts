import type { SessionUser } from '@motorent/contracts/auth';
import type { ProblemDetails } from '@motorent/contracts/errors';
import { API_PREFIX } from '@motorent/contracts/http';
import { HttpResponse, http } from 'msw';

/** Absolute api URL as the app requests it in jsdom (origin http://localhost:3000). */
export const apiUrl = (path: string) => `http://localhost:3000${API_PREFIX}${path}`;

export const ownerUser: SessionUser = {
  id: 'u-owner',
  username: 'chu',
  displayName: 'Chủ tiệm',
  role: 'OWNER',
};
export const staffUser: SessionUser = {
  id: 'u-staff',
  username: 'lan',
  displayName: 'Lan',
  role: 'STAFF',
};

/** A problem+json response like the api sends. */
export function problem(status: number, code: string, extra: Partial<ProblemDetails> = {}) {
  return HttpResponse.json(
    { type: 'about:blank', title: 'Error', status, code, ...extra },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

/** Signed in as `user` (GET /auth/me). */
export const signedInAs = (user: SessionUser) =>
  http.get(apiUrl('/auth/me'), () => HttpResponse.json(user));

/** Signed out: /auth/me and /auth/refresh both answer 401. */
export const signedOut = [
  http.get(apiUrl('/auth/me'), () => problem(401, 'AUTH_REQUIRED')),
  http.post(apiUrl('/auth/refresh'), () => problem(401, 'AUTH_REFRESH_INVALID')),
];

/** Defaults: signed out. */
export const defaultHandlers = [...signedOut];
