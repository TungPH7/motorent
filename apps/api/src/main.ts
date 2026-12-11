import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { configureApp } from './setup-app';
import { setupSwagger } from './setup-swagger';

async function bootstrap(): Promise<void> {
  // bufferLogs keeps the boot logs until the Pino logger is ready.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  configureApp(app);
  // SIGTERM/SIGINT → onModuleDestroy (Prisma disconnect): graceful shutdown in Docker.
  app.enableShutdownHooks();

  const configService = app.get(ConfigService);
  const isProduction = configService.get<string>('app.nodeEnv') === 'production';

  // Swagger only outside production: the schema of an internal api is not published.
  if (!isProduction) {
    setupSwagger(app);
  }

  const port = configService.get<number>('app.port', 3000);
  await app.listen(port);
}
void bootstrap();
