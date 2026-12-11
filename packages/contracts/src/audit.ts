/** What an audit log row records. Later plans append to both lists. */
export const AUDIT_ACTIONS = ['USER_CREATED', 'USER_UPDATED', 'USER_PASSWORD_RESET'] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_ENTITY_TYPES = ['User'] as const;

export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number];
