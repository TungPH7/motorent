import { BadRequestException } from '@nestjs/common';
import { loginRequestSchema } from '@motorent/contracts/auth';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(loginRequestSchema);

  it('returns the parsed value', () => {
    expect(pipe.transform({ username: ' Lan ', password: 'p' })).toEqual({
      username: 'lan',
      password: 'p',
    });
  });

  it('throws a VALIDATION_FAILED error that names each field', () => {
    let caught: unknown;
    try {
      pipe.transform({ username: 'la n', password: '' });
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(BadRequestException);
    expect((caught as BadRequestException).getResponse()).toEqual({
      code: 'VALIDATION_FAILED',
      errors: [
        { field: 'username', message: 'usernameFormat' },
        { field: 'password', message: 'too_small' },
      ],
    });
  });

  it('rejects unknown fields', () => {
    expect(() => pipe.transform({ username: 'lan', password: 'p', role: 'OWNER' })).toThrow(
      BadRequestException,
    );
  });
});
