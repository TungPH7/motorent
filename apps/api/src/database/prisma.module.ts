import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * @Global: PrismaService inject được ở mọi module mà không cần import lại
 * (hạ tầng dùng chung toàn app) — xem convention/04.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
