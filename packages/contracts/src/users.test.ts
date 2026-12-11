import { describe, expect, it } from 'vitest';
import { createUserRequestSchema, updateUserRequestSchema } from './users.js';

const valid = { username: 'Minh', displayName: ' Minh ', password: 'a'.repeat(12), role: 'STAFF' };

describe('createUserRequestSchema', () => {
  it('normalises username and display name', () => {
    expect(createUserRequestSchema.parse(valid)).toMatchObject({
      username: 'minh',
      displayName: 'Minh',
    });
  });

  it('needs a password of at least 12 characters', () => {
    expect(createUserRequestSchema.safeParse({ ...valid, password: 'a'.repeat(11) }).success).toBe(
      false,
    );
  });

  it('only knows the roles OWNER and STAFF', () => {
    expect(createUserRequestSchema.safeParse({ ...valid, role: 'ADMIN' }).success).toBe(false);
  });
});

describe('updateUserRequestSchema', () => {
  it('rejects an empty change', () => {
    expect(updateUserRequestSchema.safeParse({}).success).toBe(false);
  });
});
