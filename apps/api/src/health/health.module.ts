import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller';

// TerminusModule provides HealthCheckService and the health indicators (PrismaHealthIndicator among them).
@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
})
export class HealthModule {}
