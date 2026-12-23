import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { Request } from 'express';
import { readApiToken } from '../../modules/api-tokens/api-token-header';
import { ApiTokensService } from '../../modules/api-tokens/api-tokens.service';
import type { AuthUser } from '../../modules/auth/types/jwt-payload';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { SESSION_ONLY_KEY } from '../decorators/session-only.decorator';

/**
 * Global guard, deny by default: every route needs a valid session (cookie) or a writer API token
 * (`Authorization: Bearer mrw_…`) except those marked `@Public()`. A token is judged on its own:
 * a wrong one is refused even when the request also carries cookies.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    private readonly reflector: Reflector,
    private readonly apiTokens: ApiTokensService,
  ) {
    super();
  }

  override canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const apiToken = readApiToken(request.get('authorization'));
    const targets = [context.getHandler(), context.getClass()];
    if (apiToken !== null && this.reflector.getAllAndOverride<boolean>(SESSION_ONLY_KEY, targets)) {
      throw new ForbiddenException({
        code: ERROR_CODES.API_TOKEN_NOT_ALLOWED,
        message: 'This needs a password sign-in; a token cannot do it.',
      });
    }
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }
    if (apiToken === null) {
      return super.canActivate(context);
    }
    return this.apiTokens.authenticate(apiToken).then((user) => {
      if (!user) {
        throw new UnauthorizedException({
          code: ERROR_CODES.AUTH_REQUIRED,
          message: 'Token not valid.',
        });
      }
      request.user = user;
      return true;
    });
  }
}
