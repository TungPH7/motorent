import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { LOG_REDACT_PATHS } from './log-redaction';
import { resolveRequestId } from './request-id';

/**
 * Structured logging (JSON) bằng Pino — xem convention/14.
 * - correlation id: đọc `x-request-id` (hoặc sinh mới), trả lại trong response header.
 * - redact: secrets and session tokens never reach the log (see log-redaction.ts).
 * - pino-pretty CHỈ khi dev + chạy trong terminal (TTY) → tránh worker-thread của
 *   transport làm treo jest/CI (non-TTY → log JSON thô, không spawn worker).
 */
@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const isProduction = config.get<string>('NODE_ENV') === 'production';
        const usePretty = !isProduction && process.stdout.isTTY === true;

        return {
          pinoHttp: {
            level: config.get<string>('LOG_LEVEL', 'info'),
            genReqId: (req, res) => {
              const id = resolveRequestId(req.headers['x-request-id']);
              res.setHeader('x-request-id', id);
              return id;
            },
            redact: LOG_REDACT_PATHS,
            transport: usePretty
              ? {
                  target: 'pino-pretty',
                  options: { singleLine: true, translateTime: 'SYS:standard' },
                }
              : undefined,
          },
        };
      },
    }),
  ],
})
export class LoggingModule {}
