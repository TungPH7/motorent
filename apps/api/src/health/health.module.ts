import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller';

// TerminusModule cung cấp HealthCheckService + các health indicator (gồm PrismaHealthIndicator).
@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
})
export class HealthModule {}
