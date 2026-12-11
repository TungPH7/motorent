import type { CookieOptions, Response } from 'express';
import {
  ACCESS_COOKIE,
  ACCESS_COOKIE_PATH,
  REFRESH_COOKIE,
  REFRESH_COOKIE_PATH,
} from './auth.constants';

export interface AuthCookieSettings {
  secure: boolean;
  accessMaxAgeSeconds: number;
  refreshMaxAgeSeconds: number;
}

function base(secure: boolean, path: string): CookieOptions {
  return { httpOnly: true, sameSite: 'strict', secure, path };
}

/** Sets the access cookie, and the refresh cookie when a new refresh token was issued. */
export function setAuthCookies(
  res: Response,
  tokens: { accessToken: string; refreshToken: string | null },
  settings: AuthCookieSettings,
): void {
  res.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...base(settings.secure, ACCESS_COOKIE_PATH),
    maxAge: settings.accessMaxAgeSeconds * 1000,
  });
  if (tokens.refreshToken !== null) {
    res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
      ...base(settings.secure, REFRESH_COOKIE_PATH),
      maxAge: settings.refreshMaxAgeSeconds * 1000,
    });
  }
}

export function clearAuthCookies(res: Response, secure: boolean): void {
  res.clearCookie(ACCESS_COOKIE, base(secure, ACCESS_COOKIE_PATH));
  res.clearCookie(REFRESH_COOKIE, base(secure, REFRESH_COOKIE_PATH));
}

/** A cookie value from cookie-parser's `req.cookies`, if it is a string. */
export function readCookie(cookies: unknown, name: string): string | undefined {
  if (typeof cookies !== 'object' || cookies === null) return undefined;
  const value = (cookies as Record<string, unknown>)[name];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}
