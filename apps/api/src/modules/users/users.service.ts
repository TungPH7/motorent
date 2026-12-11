import { Injectable } from '@nestjs/common';
import { Clock } from '../../common/clock/clock';
import { PrismaService } from '../../database/prisma.service';
import type { User } from '../../generated/prisma/client';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  /** The account with this (already normalised) username, if any. */
  findByUsername(username: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { username } });
  }

  async touchLastLogin(id: string): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { lastLoginAt: this.clock.now() } });
  }
}
