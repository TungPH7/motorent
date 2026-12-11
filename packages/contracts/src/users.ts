import { z } from 'zod';
import { usernameSchema } from './auth.js';
import { roleSchema } from './roles.js';

/** Password set by the owner for an account: 12–128 characters, no composition rules (OWASP ASVS). */
export const newPasswordSchema = z.string().min(12).max(128);

export const displayNameSchema = z.string().trim().min(1).max(80);

export const createUserRequestSchema = z.strictObject({
  username: usernameSchema,
  displayName: displayNameSchema,
  password: newPasswordSchema,
  role: roleSchema,
});

export type CreateUserRequest = z.infer<typeof createUserRequestSchema>;

/** A change to an account; at least one field must be present. */
export const updateUserRequestSchema = z
  .strictObject({
    displayName: displayNameSchema.optional(),
    role: roleSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((change) => Object.values(change).some((value) => value !== undefined), {
    params: { key: 'emptyUpdate' },
  });

export type UpdateUserRequest = z.infer<typeof updateUserRequestSchema>;

export const resetPasswordRequestSchema = z.strictObject({
  password: newPasswordSchema,
});

export type ResetPasswordRequest = z.infer<typeof resetPasswordRequestSchema>;

export const userSummarySchema = z.object({
  id: z.string(),
  username: z.string(),
  displayName: z.string(),
  role: roleSchema,
  isActive: z.boolean(),
  lastLoginAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});

export type UserSummary = z.infer<typeof userSummarySchema>;

export const userListResponseSchema = z.object({
  data: z.array(userSummarySchema),
});

export type UserListResponse = z.infer<typeof userListResponseSchema>;
