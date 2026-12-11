import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import type { Request, Response } from 'express';
import { PinoLogger } from 'nestjs-pino';
import { toProblemDetails } from '../errors/problem-details';

/**
 * Global exception filter: turns every error into RFC 9457 Problem Details.
 * - traceId is the request's `x-request-id` (set by the logger), so a response can be matched to its logs.
 * - Only 5xx errors log a full stack; the client only ever gets a safe message.
 * Registered through APP_FILTER so it can inject PinoLogger.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(AllExceptionsFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const headerId = response.getHeader('x-request-id');
    const traceId = typeof headerId === 'string' ? headerId : undefined;

    const { status, body } = toProblemDetails(exception, request.url, traceId);

    if (status >= 500) {
      // 5xx is a server fault: log the full stack (the client only gets a safe message)
      this.logger.error({ err: exception, traceId }, 'Unhandled exception');
    }

    response.status(status).type('application/problem+json').send(JSON.stringify(body));
  }
}
