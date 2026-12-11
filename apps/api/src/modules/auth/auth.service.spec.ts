import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { SessionsService } from '../sessions/sessions.service';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

// Wrap the real argon2.verify so a test can count calls (module exports are not spy-able).
jest.mock('argon2', () => {
  const actual = jest.requireActual<typeof import('argon2')>('argon2');
  return { ...actual, verify: jest.fn(actual.verify) };
});

function errorCode(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => 'resolved',
    (e: unknown) =>
      e instanceof UnauthorizedException || e instanceof ForbiddenException
        ? (e.getResponse() as { code?: string }).code
        : e,
  );
}

describe('AuthService', () => {
  let service: AuthService;
  let passwordHash: string;
  const users = { findByUsername: jest.fn(), touchLastLogin: jest.fn() };
  const sessions = { create: jest.fn(), rotate: jest.fn(), revokeByRefreshToken: jest.fn() };
  const jwt = { signAsync: jest.fn() };

  beforeAll(async () => {
    passwordHash = await argon2.hash('staff-password-1');
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    jwt.signAsync.mockResolvedValue('access.jwt');
    sessions.create.mockResolvedValue({ sessionId: 's1', refreshToken: 's1.secret' });
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: users },
        { provide: SessionsService, useValue: sessions },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  const lan = () => ({
    id: 'u1',
    username: 'lan',
    displayName: 'Lan',
    role: 'STAFF',
    isActive: true,
    passwordHash,
  });

  it('signs in: opens a session, signs an access token with sub and sid, records the login', async () => {
    users.findByUsername.mockResolvedValue(lan());
    const result = await service.login({ username: 'lan', password: 'staff-password-1' }, 'Safari');
    expect(result).toEqual({
      user: { id: 'u1', username: 'lan', displayName: 'Lan', role: 'STAFF' },
      accessToken: 'access.jwt',
      refreshToken: 's1.secret',
    });
    expect(sessions.create).toHaveBeenCalledWith('u1', 'Safari');
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 'u1', sid: 's1' });
    expect(users.touchLastLogin).toHaveBeenCalledWith('u1');
  });

  it('answers a wrong password with AUTH_INVALID_CREDENTIALS', async () => {
    users.findByUsername.mockResolvedValue(lan());
    await expect(
      errorCode(service.login({ username: 'lan', password: 'wrong' }, null)),
    ).resolves.toBe('AUTH_INVALID_CREDENTIALS');
    expect(sessions.create).not.toHaveBeenCalled();
  });

  it('still runs argon2 for an unknown user, and gives the same answer', async () => {
    users.findByUsername.mockResolvedValue(null);
    const verify = jest.mocked(argon2.verify);
    await expect(
      errorCode(service.login({ username: 'nobody', password: 'wrong' }, null)),
    ).resolves.toBe('AUTH_INVALID_CREDENTIALS');
    expect(verify).toHaveBeenCalledTimes(1);
  });

  it('refuses a disabled account with AUTH_ACCOUNT_DISABLED, after checking the password', async () => {
    users.findByUsername.mockResolvedValue({ ...lan(), isActive: false });
    await expect(
      errorCode(service.login({ username: 'lan', password: 'staff-password-1' }, null)),
    ).resolves.toBe('AUTH_ACCOUNT_DISABLED');
    await expect(
      errorCode(service.login({ username: 'lan', password: 'wrong' }, null)),
    ).resolves.toBe('AUTH_INVALID_CREDENTIALS');
    expect(sessions.create).not.toHaveBeenCalled();
  });

  it('refreshes: signs a new access token for the rotated session', async () => {
    sessions.rotate.mockResolvedValue({ userId: 'u1', sessionId: 's1', refreshToken: 's1.next' });
    await expect(service.refresh('s1.secret')).resolves.toEqual({
      accessToken: 'access.jwt',
      refreshToken: 's1.next',
    });
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 'u1', sid: 's1' });
  });
});
