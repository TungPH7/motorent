import { leavesNoActiveOwner, toUserSummary } from './users.rules';

describe('leavesNoActiveOwner', () => {
  const owner = { role: 'OWNER' as const, isActive: true };

  it('is true when the only active owner is disabled or demoted', () => {
    expect(leavesNoActiveOwner(owner, { isActive: false }, 0)).toBe(true);
    expect(leavesNoActiveOwner(owner, { role: 'STAFF' }, 0)).toBe(true);
  });

  it('is false while another active owner remains', () => {
    expect(leavesNoActiveOwner(owner, { isActive: false }, 1)).toBe(false);
  });

  it('is false for a change that keeps the owner active, or for staff', () => {
    expect(leavesNoActiveOwner(owner, { displayName: 'Chu' }, 0)).toBe(false);
    expect(leavesNoActiveOwner(owner, { role: 'OWNER', isActive: true }, 0)).toBe(false);
    expect(leavesNoActiveOwner({ role: 'STAFF', isActive: true }, { isActive: false }, 0)).toBe(
      false,
    );
  });
});

describe('toUserSummary', () => {
  it('keeps the public fields, dates as ISO strings, and never the password hash', () => {
    const summary = toUserSummary({
      id: 'u1',
      username: 'lan',
      displayName: 'Lan',
      passwordHash: '$argon2id$secret',
      role: 'STAFF',
      isActive: true,
      lastLoginAt: null,
      createdAt: new Date('2026-12-12T01:00:00.000Z'),
      updatedAt: new Date('2026-12-12T02:00:00.000Z'),
    });
    expect(summary).toEqual({
      id: 'u1',
      username: 'lan',
      displayName: 'Lan',
      role: 'STAFF',
      isActive: true,
      lastLoginAt: null,
      createdAt: '2026-12-12T01:00:00.000Z',
    });
  });
});
