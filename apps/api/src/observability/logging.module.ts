import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import type { Options } from 'pino-http';
import { LOG_REDACT_PATHS, serializeRequest } from './log-redaction';
import { resolveRequestId } from './request-id';

/** The pino-http options of the api: correlation id, redaction and the request serializer. */
export function createPinoHttpOptions(level: string, usePretty: boolean): Options {
  return {
    level,
    genReqId: (req, res) => {
      const id = resolveRequestId(req.headers['x-request-id']);
      res.setHeader('x-request-id', id);
      return id;
    },
    redact: LOG_REDACT_PATHS,
    serializers: { req: serializeRequest },
    transport: usePretty
      ? {
          target: 'pino-pretty',
          options: { singleLine: true, translateTime: 'SYS:standard' },
        }
      : undefined,
  };
}

/**
 * Structured JSON logs with Pino.
 * - correlation id: reads `x-request-id` (or makes one) and returns it in the response header.
 * - redact: secrets and session tokens never reach the log (see log-redaction.ts).
 * - pino-pretty only in development in a terminal (TTY): its worker thread would hang Jest and CI,
 *   which get raw JSON instead.
 */
@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const isProduction = config.get<string>('NODE_ENV') === 'production';
        const usePretty = !isProduction && process.stdout.isTTY === true;
        return {
          pinoHttp: createPinoHttpOptions(config.get<string>('LOG_LEVEL', 'info'), usePretty),
        };
      },
    }),
  ],
})
export class LoggingModule {}
