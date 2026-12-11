import type { Role } from '@motorent/contracts/roles';
import type { UpdateUserRequest, UserSummary } from '@motorent/contracts/users';
import type { User } from '../../generated/prisma/client';

/**
 * True when applying `change` to `target` would leave the shop without an active owner.
 * `otherActiveOwners` counts the active owners other than the target.
 */
export function leavesNoActiveOwner(
  target: { role: Role; isActive: boolean },
  change: UpdateUserRequest,
  otherActiveOwners: number,
): boolean {
  const wasActiveOwner = target.role === 'OWNER' && target.isActive;
  const staysActiveOwner =
    (change.role ?? target.role) === 'OWNER' && (change.isActive ?? target.isActive);
  return wasActiveOwner && !staysActiveOwner && otherActiveOwners === 0;
}

/** The public view of an account: what the api returns and what the audit log stores. */
export function toUserSummary(user: User): UserSummary {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}
