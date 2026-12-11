import { describe, expect, it } from 'vitest';
import { loginRequestSchema, usernameSchema } from './auth.js';

describe('usernameSchema', () => {
  it('trims and lowercases what a phone keyboard types', () => {
    expect(usernameSchema.parse('  Lan.Nguyen ')).toBe('lan.nguyen');
  });

  it('rejects spaces inside, and names shorter than 3 characters', () => {
    const inner = usernameSchema.safeParse('la n');
    expect(inner.success).toBe(false);
    expect(inner.error?.issues[0]).toMatchObject({
      code: 'custom',
      params: { key: 'usernameFormat' },
    });
    expect(usernameSchema.safeParse('la').success).toBe(false);
  });
});

describe('loginRequestSchema', () => {
  it('accepts any non-empty password up to 128 characters', () => {
    expect(loginRequestSchema.safeParse({ username: 'lan', password: 'x' }).success).toBe(true);
    expect(loginRequestSchema.safeParse({ username: 'lan', password: '' }).success).toBe(false);
    expect(
      loginRequestSchema.safeParse({ username: 'lan', password: 'x'.repeat(129) }).success,
    ).toBe(false);
  });
});
