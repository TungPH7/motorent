import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { toProblemDetails } from './problem-details';

function prismaError(code: string, message = 'prisma error'): Error {
  return Object.assign(new Error(message), { name: 'PrismaClientKnownRequestError', code });
}

describe('toProblemDetails', () => {
  it('turns a body past the size limit into a 413 problem', () => {
    const tooLarge = Object.assign(new Error('request entity too large'), {
      type: 'entity.too.large',
      status: 413,
    });
    const { status, body } = toProblemDetails(tooLarge, '/api/v1/users', undefined);
    expect(status).toBe(413);
    expect(body).toMatchObject({
      status: 413,
      title: 'Payload Too Large',
      code: 'PAYLOAD_TOO_LARGE',
    });
  });

  it('turns a NotFoundException into a 404 problem with code NOT_FOUND', () => {
    const { status, body } = toProblemDetails(
      new NotFoundException('User not found'),
      '/api/v1/users/1',
      'trace-1',
    );
    expect(status).toBe(404);
    expect(body).toMatchObject({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      detail: 'User not found',
      instance: '/api/v1/users/1',
      code: 'NOT_FOUND',
      traceId: 'trace-1',
    });
  });

  it('keeps the code given by the exception', () => {
    const { status, body } = toProblemDetails(
      new UnauthorizedException({ code: 'AUTH_INVALID_CREDENTIALS', message: 'x' }),
      '/api/v1/auth/login',
      undefined,
    );
    expect(status).toBe(401);
    expect(body.code).toBe('AUTH_INVALID_CREDENTIALS');
    expect(body.detail).toBe('x');
  });

  it('passes field errors through with their field names', () => {
    const { status, body } = toProblemDetails(
      new BadRequestException({
        code: 'VALIDATION_FAILED',
        errors: [{ field: 'username', message: 'too_small' }],
      }),
      '/api/v1/users',
      undefined,
    );
    expect(status).toBe(400);
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.errors).toEqual([{ field: 'username', message: 'too_small' }]);
  });

  it('derives the code from the status when none is given', () => {
    const code = (e: unknown) => toProblemDetails(e, '/x', undefined).body.code;
    expect(code(new UnauthorizedException())).toBe('AUTH_REQUIRED');
    expect(code(new ForbiddenException())).toBe('FORBIDDEN');
    expect(code(new HttpException('slow down', HttpStatus.TOO_MANY_REQUESTS))).toBe('RATE_LIMITED');
    expect(code(new BadRequestException(['a must be a string']))).toBe('VALIDATION_FAILED');
    expect(code(new ConflictException())).toBe('CONFLICT');
  });

  it('keeps the array message of a class-validator error as errors[]', () => {
    const { body } = toProblemDetails(
      new BadRequestException(['page must be an integer']),
      '/x',
      undefined,
    );
    expect(body.errors).toEqual([{ message: 'page must be an integer' }]);
  });

  it('maps Prisma P2002 to 409 CONFLICT and P2025 to 404 NOT_FOUND', () => {
    expect(toProblemDetails(prismaError('P2002'), '/x', undefined)).toMatchObject({
      status: 409,
      body: { code: 'CONFLICT' },
    });
    expect(toProblemDetails(prismaError('P2025'), '/x', undefined)).toMatchObject({
      status: 404,
      body: { code: 'NOT_FOUND' },
    });
  });

  it('answers an unknown error with 500 INTERNAL_ERROR and hides its message', () => {
    const { status, body } = toProblemDetails(new Error('secret DB password xyz'), '/x', 't3');
    expect(status).toBe(500);
    expect(body.title).toBe('Internal Server Error');
    expect(body.code).toBe('INTERNAL_ERROR');
    expect(body.detail).not.toContain('secret');
    expect(body.traceId).toBe('t3');
  });
});
