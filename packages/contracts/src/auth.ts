import { z } from 'zod';
import { roleSchema } from './roles.js';

/** Lowercase latin letters, digits, dot, underscore and hyphen; 3–32 characters. */
export const USERNAME_PATTERN = /^[a-z0-9._-]{3,32}$/;

/**
 * Username as typed on a phone: surrounding spaces and capitals are dropped before the check,
 * so "Lan " and "lan" are the same account. A failed check is a custom issue whose
 * `params.key` names the message the UI shows (`validation.usernameFormat`).
 */
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .refine((value) => USERNAME_PATTERN.test(value), { params: { key: 'usernameFormat' } });

export const loginRequestSchema = z.strictObject({
  username: usernameSchema,
  password: z.string().min(1).max(128),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const sessionUserSchema = z.object({
  id: z.string(),
  username: z.string(),
  displayName: z.string(),
  role: roleSchema,
});

export type SessionUser = z.infer<typeof sessionUserSchema>;
