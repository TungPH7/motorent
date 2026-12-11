import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { HealthCheck, HealthCheckService, PrismaHealthIndicator } from '@nestjs/terminus';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator';
import { PrismaService } from '../database/prisma.service';

/**
 * Health probes for Docker. Version-neutral (`/health`, `/health/ready`, no `/v1`).
 * `@Public`: no session needed. `@SkipThrottle`: probes run all the time and must not hit the rate limit.
 * - liveness (`/health`): is the process up? Does not touch the database, so a slow database does not
 *   get the container restarted.
 * - readiness (`/health/ready`): can it serve? Pings the database; 503 while the database is down.
 */
@ApiTags('Health')
@Public()
@SkipThrottle()
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly prismaHealth: PrismaHealthIndicator,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  @HealthCheck()
  liveness() {
    return this.health.check([]); // no checks: 200 while the process runs
  }

  @Get('ready')
  @HealthCheck()
  readiness() {
    return this.health.check([() => this.prismaHealth.pingCheck('database', this.prisma)]);
  }
}
