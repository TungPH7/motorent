import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { HealthCheck, HealthCheckService, PrismaHealthIndicator } from '@nestjs/terminus';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator';
import { PrismaService } from '../database/prisma.service';

/**
 * Health probes cho container/k8s. Version-neutral (`/health`, `/health/ready` — KHÔNG có `/v1`).
 * `@Public`: bỏ qua JWT. `@SkipThrottle`: probe gọi liên tục → không rate-limit.
 * - **liveness** (`/health`): process còn sống? KHÔNG phụ thuộc DB → k8s không restart oan khi DB chậm.
 * - **readiness** (`/health/ready`): sẵn sàng nhận traffic? Ping DB → DB sập trả **503**, LB ngừng gửi request.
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
    return this.health.check([]); // rỗng → 200 nếu process còn chạy
  }

  @Get('ready')
  @HealthCheck()
  readiness() {
    return this.health.check([() => this.prismaHealth.pingCheck('database', this.prisma)]);
  }
}
