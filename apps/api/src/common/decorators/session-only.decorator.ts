import { SetMetadata } from '@nestjs/common';

export const SESSION_ONLY_KEY = 'sessionOnly';

/**
 * Marks a route that belongs to a password sign-in (a session): sign out, refresh, password change.
 * JwtAuthGuard answers 403 API_TOKEN_NOT_ALLOWED when the request carries a writer API token.
 */
export const SessionOnly = () => SetMetadata(SESSION_ONLY_KEY, true);
