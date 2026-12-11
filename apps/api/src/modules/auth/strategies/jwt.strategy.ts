import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { Request } from 'express';
import { Strategy } from 'passport-jwt';
import { SessionsService } from '../../sessions/sessions.service';
import { readCookie } from '../auth-cookies';
import { ACCESS_COOKIE } from '../auth.constants';
import type { AuthUser, JwtPayload } from '../types/jwt-payload';

/**
 * Checks the access token from the `mr_at` cookie, then reloads its session and user:
 * a revoked session, a disabled account or a changed role takes effect at the next request.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly sessions: SessionsService,
  ) {
    super({
      jwtFromRequest: (req: Request) => readCookie(req.cookies, ACCESS_COOKIE) ?? null,
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      algorithms: ['HS256'],
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    const session = await this.sessions.findActive(payload.sid);
    if (!session || session.user.id !== payload.sub || !session.user.isActive) {
      throw new UnauthorizedException({
        code: ERROR_CODES.AUTH_REQUIRED,
        message: 'Session ended.',
      });
    }
    return {
      userId: session.user.id,
      username: session.user.username,
      displayName: session.user.displayName,
      role: session.user.role,
      sessionId: payload.sid,
    };
  }
}
