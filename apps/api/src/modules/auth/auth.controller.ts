import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { loginRequestSchema, type LoginRequest, type SessionUser } from '@motorent/contracts/auth';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { Request, Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { SessionOnly } from '../../common/decorators/session-only.decorator';
import { durationToSeconds } from '../../common/lib/duration';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  clearAuthCookies,
  readCookie,
  setAuthCookies,
  type AuthCookieSettings,
} from './auth-cookies';
import { REFRESH_COOKIE } from './auth.constants';
import { LoginRateLimited } from './login-throttle';
import { AuthService } from './auth.service';
import type { AuthUser } from './types/jwt-payload';

const DAY_SECONDS = 86_400;

@ApiTags('Auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  private cookieSettings(): AuthCookieSettings {
    return {
      secure: this.config.get<boolean>('app.cookieSecure', true),
      accessMaxAgeSeconds: durationToSeconds(
        this.config.get<string>('app.jwtAccessExpiresIn', '15m'),
      ),
      refreshMaxAgeSeconds: this.config.get<number>('app.sessionTtlDays', 30) * DAY_SECONDS,
    };
  }

  @Public()
  @LoginRateLimited()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign in on this device; sets the session cookies.' })
  async login(
    @Body(new ZodValidationPipe(loginRequestSchema)) body: LoginRequest,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionUser> {
    const result = await this.auth.login(body, req.get('user-agent') ?? null);
    setAuthCookies(res, result, this.cookieSettings());
    return result.user;
  }

  @Public()
  @SessionOnly()
  @Post('refresh')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'New access cookie from the refresh cookie (rotates it).' })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    const token = readCookie(req.cookies, REFRESH_COOKIE);
    if (!token) {
      throw new UnauthorizedException({
        code: ERROR_CODES.AUTH_REFRESH_INVALID,
        message: 'No refresh token.',
      });
    }
    const tokens = await this.auth.refresh(token);
    setAuthCookies(res, tokens, this.cookieSettings());
  }

  @Public()
  @SessionOnly()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Sign out this device; ends its session and clears the cookies.' })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.auth.logout(readCookie(req.cookies, REFRESH_COOKIE));
    clearAuthCookies(res, this.cookieSettings().secure);
  }

  @Get('me')
  @ApiCookieAuth()
  @ApiOperation({ summary: 'The signed-in user.' })
  me(@CurrentUser() user: AuthUser): SessionUser {
    return {
      id: user.userId,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
    };
  }
}
