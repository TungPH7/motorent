import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { LoginRequest, SessionUser } from '@motorent/contracts/auth';
import { ERROR_CODES } from '@motorent/contracts/errors';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { SessionsService } from '../sessions/sessions.service';
import { UsersService } from '../users/users.service';
import type { JwtPayload } from './types/jwt-payload';

export interface LoginResult {
  user: SessionUser;
  accessToken: string;
  refreshToken: string;
}

function invalidCredentials(): UnauthorizedException {
  return new UnauthorizedException({
    code: ERROR_CODES.AUTH_INVALID_CREDENTIALS,
    message: 'Wrong username or password.',
  });
}

@Injectable()
export class AuthService {
  /** Hash of a random password, verified for unknown usernames so both answers take as long. */
  private dummyHash: Promise<string> | undefined;

  constructor(
    private readonly users: UsersService,
    private readonly sessions: SessionsService,
    private readonly jwt: JwtService,
  ) {}

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= argon2.hash(randomBytes(32).toString('base64url'));
    return this.dummyHash;
  }

  private signAccessToken(userId: string, sessionId: string): Promise<string> {
    const payload: JwtPayload = { sub: userId, sid: sessionId };
    return this.jwt.signAsync(payload);
  }

  async login(credentials: LoginRequest, userAgent: string | null): Promise<LoginResult> {
    const user = await this.users.findByUsername(credentials.username);
    if (!user) {
      await argon2.verify(await this.getDummyHash(), credentials.password);
      throw invalidCredentials();
    }
    if (!(await argon2.verify(user.passwordHash, credentials.password))) {
      throw invalidCredentials();
    }
    if (!user.isActive) {
      throw new ForbiddenException({
        code: ERROR_CODES.AUTH_ACCOUNT_DISABLED,
        message: 'This account is disabled.',
      });
    }
    const { sessionId, refreshToken } = await this.sessions.create(user.id, userAgent);
    const accessToken = await this.signAccessToken(user.id, sessionId);
    await this.users.touchLastLogin(user.id);
    return {
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
      },
      accessToken,
      refreshToken,
    };
  }

  async refresh(
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string | null }> {
    const rotated = await this.sessions.rotate(refreshToken);
    const accessToken = await this.signAccessToken(rotated.userId, rotated.sessionId);
    return { accessToken, refreshToken: rotated.refreshToken };
  }

  logout(refreshToken: string | undefined): Promise<void> {
    return refreshToken ? this.sessions.revokeByRefreshToken(refreshToken) : Promise.resolve();
  }
}
