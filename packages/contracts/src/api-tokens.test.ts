import { describe, expect, it } from 'vitest';
import {
  API_TOKEN_NAME_MAX,
  API_TOKEN_PREFIX,
  API_TOKEN_SHOWN_PREFIX_LENGTH,
  API_TOKENS_PER_USER_MAX,
  apiTokenListSchema,
  createApiTokenRequestSchema,
  createdApiTokenSchema,
} from './api-tokens.js';
import { AUDIT_ACTIONS } from './audit.js';
import { ERROR_CODES } from './errors.js';

describe('api tokens contract', () => {
  it('keeps the agreed constants', () => {
    expect(API_TOKEN_PREFIX).toBe('mrw_');
    expect(API_TOKEN_SHOWN_PREFIX_LENGTH).toBe(8);
    expect(API_TOKENS_PER_USER_MAX).toBe(5);
  });

  it('trims the name and refuses an empty or a long one', () => {
    expect(createApiTokenRequestSchema.parse({ name: '  Agent  ' })).toEqual({ name: 'Agent' });
    expect(createApiTokenRequestSchema.safeParse({ name: '   ' }).success).toBe(false);
    expect(
      createApiTokenRequestSchema.safeParse({ name: 'x'.repeat(API_TOKEN_NAME_MAX + 1) }).success,
    ).toBe(false);
    expect(createApiTokenRequestSchema.safeParse({ name: 'a', extra: 1 }).success).toBe(false);
  });

  it('parses a listed token without the secret and a created one with it', () => {
    const base = {
      id: 'tok1',
      name: 'Agent',
      prefix: 'mrw_abcd',
      createdAt: '2026-12-24T01:00:00.000Z',
      lastUsedAt: null,
      revokedAt: null,
      createdByName: 'Chủ tiệm',
    };
    expect(apiTokenListSchema.parse({ data: [base] }).data).toHaveLength(1);
    expect(createdApiTokenSchema.safeParse(base).success).toBe(false);
    expect(createdApiTokenSchema.parse({ ...base, token: 'mrw_abcdsecret' }).token).toBe(
      'mrw_abcdsecret',
    );
  });

  it('names its error codes and audit actions', () => {
    expect(ERROR_CODES.API_TOKEN_WRITER_ONLY).toBe('API_TOKEN_WRITER_ONLY');
    expect(ERROR_CODES.API_TOKEN_LIMIT).toBe('API_TOKEN_LIMIT');
    expect(ERROR_CODES.API_TOKEN_NOT_ALLOWED).toBe('API_TOKEN_NOT_ALLOWED');
    expect(AUDIT_ACTIONS).toContain('API_TOKEN_CREATED');
    expect(AUDIT_ACTIONS).toContain('API_TOKEN_REVOKED');
  });
});
