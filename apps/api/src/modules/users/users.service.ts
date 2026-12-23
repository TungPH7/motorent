import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type {
  CreateUserRequest,
  UpdateUserRequest,
  UserListResponse,
  UserSummary,
} from '@motorent/contracts/users';
import * as argon2 from 'argon2';
import { Clock } from '../../common/clock/clock';
import { PrismaService } from '../../database/prisma.service';
import { Prisma, type User } from '../../generated/prisma/client';
import { ApiTokensService } from '../api-tokens/api-tokens.service';
import { AuditService } from '../audit/audit.service';
import { SessionsService } from '../sessions/sessions.service';
import { leavesNoActiveOwner, toUserSummary } from './users.rules';

function usernameTaken(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.CONFLICT_USERNAME_TAKEN,
    message: 'This username is taken.',
    errors: [{ field: 'username', message: ERROR_CODES.CONFLICT_USERNAME_TAKEN }],
  });
}

function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly audit: AuditService,
    private readonly sessions: SessionsService,
    private readonly apiTokens: ApiTokensService,
  ) {}

  /** The account with this (already normalised) username, if any. */
  findByUsername(username: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { username } });
  }

  async touchLastLogin(id: string): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { lastLoginAt: this.clock.now() } });
  }

  async list(): Promise<UserListResponse> {
    const users = await this.prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
    return { data: users.map(toUserSummary) };
  }

  async create(actorId: string, input: CreateUserRequest): Promise<UserSummary> {
    const passwordHash = await argon2.hash(input.password);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            username: input.username,
            displayName: input.displayName,
            passwordHash,
            role: input.role,
          },
        });
        const summary = toUserSummary(user);
        await this.audit.record(tx, {
          actorId,
          action: 'USER_CREATED',
          entityType: 'User',
          entityId: user.id,
          before: null,
          after: { ...summary },
        });
        return summary;
      });
    } catch (e) {
      if (isUniqueViolation(e)) throw usernameTaken();
      throw e;
    }
  }

  async update(actorId: string, id: string, change: UpdateUserRequest): Promise<UserSummary> {
    const updated = await this.prisma.$transaction(async (tx) => {
      // Lock the active owner rows: two owners demoting each other at once cannot both succeed.
      await tx.$queryRaw`SELECT id FROM users WHERE role = 'OWNER' AND is_active = true FOR UPDATE`;
      const target = await tx.user.findUnique({ where: { id } });
      if (!target)
        throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'No such account.' });
      const otherActiveOwners = await tx.user.count({
        where: { role: 'OWNER', isActive: true, id: { not: id } },
      });
      if (leavesNoActiveOwner(target, change, otherActiveOwners)) {
        throw new ConflictException({
          code: ERROR_CODES.OWNER_REQUIRED,
          message: 'The shop needs at least one active owner.',
        });
      }
      const user = await tx.user.update({
        where: { id },
        data: {
          displayName: change.displayName,
          role: change.role,
          isActive: change.isActive,
        },
      });
      await this.audit.record(tx, {
        actorId,
        action: 'USER_UPDATED',
        entityType: 'User',
        entityId: id,
        before: { ...toUserSummary(target) },
        after: { ...toUserSummary(user) },
      });
      // A token must not come back when the account is enabled or made a writer again.
      if (!user.isActive || (target.role === 'WRITER' && user.role !== 'WRITER')) {
        await this.apiTokens.revokeAllForUser(tx, actorId, id);
      }
      return user;
    });
    if (!updated.isActive) {
      await this.sessions.revokeAllForUser(id);
    }
    return toUserSummary(updated);
  }

  async resetPassword(actorId: string, id: string, password: string): Promise<void> {
    const passwordHash = await argon2.hash(password);
    await this.prisma.$transaction(async (tx) => {
      const target = await tx.user.findUnique({ where: { id } });
      if (!target)
        throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'No such account.' });
      const user = await tx.user.update({ where: { id }, data: { passwordHash } });
      const summary = { ...toUserSummary(user) };
      await this.audit.record(tx, {
        actorId,
        action: 'USER_PASSWORD_RESET',
        entityType: 'User',
        entityId: id,
        before: summary,
        after: summary,
      });
      await this.apiTokens.revokeAllForUser(tx, actorId, id);
    });
    await this.sessions.revokeAllForUser(id);
  }
}
