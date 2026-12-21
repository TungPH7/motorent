import { z } from 'zod';

/** Roles of an A2 account. A writer only drafts articles (Phase 2). */
export const ROLES = ['OWNER', 'STAFF', 'WRITER'] as const;

export type Role = (typeof ROLES)[number];

export const roleSchema = z.enum(ROLES);
