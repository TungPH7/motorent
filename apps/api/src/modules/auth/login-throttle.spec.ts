import type { ExecutionContext } from '@nestjs/common';
import { isLoginRateLimited, LoginRateLimited } from './login-throttle';

function login(): void {}
function other(): void {}
LoginRateLimited()(login);

const contextFor = (handler: () => void): ExecutionContext =>
  ({ getHandler: () => handler }) as unknown as ExecutionContext;

describe('login throttle', () => {
  it('applies only to routes marked @LoginRateLimited()', () => {
    expect(isLoginRateLimited(contextFor(login))).toBe(true);
    expect(isLoginRateLimited(contextFor(other))).toBe(false);
  });
});
