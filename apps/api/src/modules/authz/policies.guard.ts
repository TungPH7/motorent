import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { Request } from 'express';
import type { AuthUser } from '../auth/types/jwt-payload';
import { CaslAbilityFactory } from './casl-ability.factory';
import { CHECK_POLICIES_KEY, type PolicyHandler } from './check-policies.decorator';

/** Global guard after JwtAuthGuard: enforces `@CheckPolicies`; routes without it pass. */
@Injectable()
export class PoliciesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly abilities: CaslAbilityFactory,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const handlers =
      this.reflector.getAllAndOverride<PolicyHandler[] | undefined>(CHECK_POLICIES_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];
    if (handlers.length === 0) return true;
    const user = context.switchToHttp().getRequest<Request & { user?: AuthUser }>().user;
    if (user) {
      const ability = this.abilities.createForUser(user);
      if (handlers.every((handler) => handler(ability))) return true;
    }
    throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN, message: 'Not allowed.' });
  }
}
