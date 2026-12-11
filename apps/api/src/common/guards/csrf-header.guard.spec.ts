import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { CsrfHeaderGuard } from './csrf-header.guard';

function contextFor(method: string, headers: Record<string, string> = {}): ExecutionContext {
  return {
    getType: () => 'http',
    switchToHttp: () => ({ getRequest: () => ({ method, headers }) }),
  } as unknown as ExecutionContext;
}

describe('CsrfHeaderGuard', () => {
  const guard = new CsrfHeaderGuard();

  it('lets safe methods through without the header', () => {
    expect(guard.canActivate(contextFor('GET'))).toBe(true);
    expect(guard.canActivate(contextFor('HEAD'))).toBe(true);
  });

  it('needs x-csrf-guard: 1 on POST, PUT, PATCH and DELETE', () => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      expect(() => guard.canActivate(contextFor(method))).toThrow(ForbiddenException);
      expect(() => guard.canActivate(contextFor(method, { 'x-csrf-guard': '0' }))).toThrow(
        ForbiddenException,
      );
      expect(guard.canActivate(contextFor(method, { 'x-csrf-guard': '1' }))).toBe(true);
    }
  });
});
