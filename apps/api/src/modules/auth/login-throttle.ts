import { type ExecutionContext, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

/**
 * Sign-in attempts per client IP per minute (brute-force guard, OWASP ASVS 2.2.1). A named throttler
 * of its own, so its limit comes from the config (LOGIN_THROTTLE_LIMIT): 5 in production, more for
 * the end-to-end suite on a local stack, where every sign-in comes from one address.
 */
export const LOGIN_THROTTLER = 'login';
export const LOGIN_THROTTLE_TTL_MS = 60_000;
export const DEFAULT_LOGIN_THROTTLE_LIMIT = 5;

const LOGIN_RATE_LIMITED = 'motorent:login-rate-limited';
const reflector = new Reflector();

/** Puts a route under the login throttler. */
export const LoginRateLimited = () => SetMetadata(LOGIN_RATE_LIMITED, true);

/** The login throttler skips every route not marked @LoginRateLimited(). */
export function isLoginRateLimited(context: ExecutionContext): boolean {
  return reflector.get<boolean | undefined>(LOGIN_RATE_LIMITED, context.getHandler()) === true;
}
