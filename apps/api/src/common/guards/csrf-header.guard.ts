import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { ERROR_CODES } from '@motorent/contracts/errors';
import { CSRF_HEADER, CSRF_HEADER_VALUE } from '@motorent/contracts/http';
import type { Request } from 'express';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * CSRF defence in depth on top of SameSite=Strict cookies: a state-changing request must carry
 * the custom header `x-csrf-guard: 1`, which a cross-site form cannot set (OWASP CSRF cheat sheet).
 */
@Injectable()
export class CsrfHeaderGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;
    const request = context.switchToHttp().getRequest<Request>();
    if (!STATE_CHANGING_METHODS.has(request.method)) return true;
    if (request.headers[CSRF_HEADER] === CSRF_HEADER_VALUE) return true;
    throw new ForbiddenException({
      code: ERROR_CODES.CSRF_HEADER_MISSING,
      message: `Missing ${CSRF_HEADER} header.`,
    });
  }
}
