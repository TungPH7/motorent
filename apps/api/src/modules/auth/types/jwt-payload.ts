import type { Role } from '@motorent/contracts/roles';

/**
 * Claims of an access token: the user and the session. The role is not in the token:
 * every request reloads it from the database, so a role change or a disabled account counts at once.
 */
export interface JwtPayload {
  sub: string;
  sid: string;
}

/** `request.user` after the access token and its session have been checked. */
export interface AuthUser {
  userId: string;
  username: string;
  displayName: string;
  role: Role;
  /** Null for a request made with a writer API token: a token is not a session. */
  sessionId: string | null;
  /** Set only for a request made with a writer API token. */
  tokenId?: string;
}
