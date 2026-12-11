import { z } from 'zod';

/** Roles of an A2 account. The writer role arrives with the CMS in Phase 2. */
export const ROLES = ['OWNER', 'STAFF'] as const;

export type Role = (typeof ROLES)[number];

export const roleSchema = z.enum(ROLES);
