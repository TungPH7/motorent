import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import type { Request, Response } from 'express';
import { PinoLogger } from 'nestjs-pino';
import { toProblemDetails } from '../errors/problem-details';

/**
 * Global exception filter — chuẩn hóa MỌI lỗi về RFC 9457 Problem Details.
 * - traceId lấy từ header `x-request-id` (đặt bởi logger folder 03) để nối log.
 * - Chỉ log stack đầy đủ cho lỗi 5xx (server-side); client chỉ nhận message an toàn.
 * Đăng ký qua APP_FILTER (để inject được PinoLogger). Xem convention/10.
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
      // 5xx = lỗi server → log stack đầy đủ (client chỉ nhận message an toàn)
      this.logger.error({ err: exception, traceId }, 'Unhandled exception');
    }

    response.status(status).type('application/problem+json').send(JSON.stringify(body));
  }
}
