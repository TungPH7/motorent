import type { AuthUser } from '../auth/types/jwt-payload';
import { Action, CaslAbilityFactory } from './casl-ability.factory';

const user = (role: AuthUser['role']): AuthUser => ({
  userId: 'u1',
  username: 'x',
  displayName: 'X',
  role,
  sessionId: 's1',
});

describe('CaslAbilityFactory', () => {
  const factory = new CaslAbilityFactory();

  it('lets the owner manage users and read the audit log', () => {
    const ability = factory.createForUser(user('OWNER'));
    expect(ability.can(Action.Manage, 'User')).toBe(true);
    expect(ability.can(Action.Read, 'AuditLog')).toBe(true);
  });

  it('gives staff no rights on users or the audit log', () => {
    const ability = factory.createForUser(user('STAFF'));
    expect(ability.can(Action.Read, 'User')).toBe(false);
    expect(ability.can(Action.Manage, 'User')).toBe(false);
    expect(ability.can(Action.Read, 'AuditLog')).toBe(false);
  });
});
