import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

/**
 * Bọc PrismaClient thành provider của Nest — xem convention/09.
 * Prisma 7 dùng query compiler + **driver adapter** (@prisma/adapter-pg) để kết nối
 * (không còn query-engine binary runtime). Connection string đọc qua ConfigService.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(configService: ConfigService) {
    super({
      adapter: new PrismaPg({
        connectionString: configService.getOrThrow<string>('DATABASE_URL'),
      }),
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    // đóng pool khi app tắt / test teardown (tránh rò kết nối)
    await this.$disconnect();
  }
}
