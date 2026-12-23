import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  API_TOKEN_PREFIX,
  API_TOKEN_SHOWN_PREFIX_LENGTH,
  API_TOKENS_PER_USER_MAX,
  type ApiToken,
  type CreatedApiToken,
} from '@motorent/contracts/api-tokens';
import { ERROR_CODES } from '@motorent/contracts/errors';
import { createHash, randomBytes } from 'node:crypto';
import { Clock } from '../../common/clock/clock';
import { PrismaService } from '../../database/prisma.service';
import type { ApiToken as ApiTokenRow, Prisma, User } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../auth/types/jwt-payload';
import { API_TOKEN_SECRET_BYTES, API_TOKEN_TOUCH_INTERVAL_MS } from './api-tokens.constants';

type TokenWithCreator = ApiTokenRow & { createdBy: Pick<User, 'displayName'> };

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function toApiToken(row: TokenWithCreator): ApiToken {
  return {
    id: row.id,
    name: row.name,
    prefix: row.prefix,
    createdAt: row.createdAt.toISOString(),
    lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
    revokedAt: row.revokedAt?.toISOString() ?? null,
    createdByName: row.createdBy.displayName,
  };
}

/** What the audit log keeps of a token: never the token itself. */
function auditView(row: ApiTokenRow): Record<string, unknown> {
  return { userId: row.userId, name: row.name, prefix: row.prefix };
}

const WITH_CREATOR = { createdBy: { select: { displayName: true } } } as const;

/**
 * Revocable API tokens for writer accounts. A token is `mrw_` + 32 random bytes (base64url); only its
 * sha256 is stored. Like a session, it is re-checked on every request (revoked, account disabled,
 * role changed), but it is not a session.
 */
@Injectable()
export class ApiTokensService {
  private readonly logger = new Logger(ApiTokensService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly audit: AuditService,
  ) {}

  async create(actorId: string, userId: string, name: string): Promise<CreatedApiToken> {
    const secret = `${API_TOKEN_PREFIX}${randomBytes(API_TOKEN_SECRET_BYTES).toString('base64url')}`;
    const row = await this.prisma.$transaction(async (tx) => {
      // Lock the account row so two requests cannot both pass the limit.
      const locked = await tx.$queryRaw<{ role: string; is_active: boolean }[]>`
        SELECT role::text AS role, is_active FROM users WHERE id = ${userId} FOR UPDATE`;
      const account = locked[0];
      if (!account) {
        throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'No such account.' });
      }
      if (account.role !== 'WRITER' || !account.is_active) {
        throw new ConflictException({
          code: ERROR_CODES.API_TOKEN_WRITER_ONLY,
          message: 'Only an active writer account may hold tokens.',
        });
      }
      const held = await tx.apiToken.count({ where: { userId, revokedAt: null } });
      if (held >= API_TOKENS_PER_USER_MAX) {
        throw new ConflictException({
          code: ERROR_CODES.API_TOKEN_LIMIT,
          message: 'This writer holds the most tokens allowed.',
        });
      }
      const created = await tx.apiToken.create({
        data: {
          userId,
          name,
          prefix: secret.slice(0, API_TOKEN_SHOWN_PREFIX_LENGTH),
          tokenHash: hashToken(secret),
          createdById: actorId,
        },
        include: WITH_CREATOR,
      });
      await this.audit.record(tx, {
        actorId,
        action: 'API_TOKEN_CREATED',
        entityType: 'ApiToken',
        entityId: created.id,
        before: null,
        after: auditView(created),
      });
      return created;
    });
    return { ...toApiToken(row), token: secret };
  }

  async list(userId: string): Promise<ApiToken[]> {
    const account = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!account) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'No such account.' });
    }
    const rows = await this.prisma.apiToken.findMany({
      where: { userId },
      include: WITH_CREATOR,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(toApiToken);
  }

  async revoke(actorId: string, userId: string, tokenId: string): Promise<ApiToken> {
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.apiToken.findFirst({
        where: { id: tokenId, userId },
        include: WITH_CREATOR,
      });
      if (!row) {
        throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'No such token.' });
      }
      if (row.revokedAt !== null) return toApiToken(row);
      const revokedAt = this.clock.now();
      // Atomic: of two concurrent revokes only one flips the row, and only that one is audited.
      const { count } = await tx.apiToken.updateMany({
        where: { id: tokenId, userId, revokedAt: null },
        data: { revokedAt },
      });
      const current = await tx.apiToken.findUniqueOrThrow({
        where: { id: tokenId },
        include: WITH_CREATOR,
      });
      if (count === 1) {
        await this.audit.record(tx, {
          actorId,
          action: 'API_TOKEN_REVOKED',
          entityType: 'ApiToken',
          entityId: tokenId,
          before: { ...auditView(row), revokedAt: null },
          after: { ...auditView(current), revokedAt: revokedAt.toISOString() },
        });
      }
      return toApiToken(current);
    });
  }

  /**
   * Revokes every unrevoked token of an account, in the caller's transaction, one audit row each.
   * Called when the account is disabled, leaves the writer role or gets a new password, so a token
   * never comes back to life when the account is enabled or made a writer again.
   */
  async revokeAllForUser(
    tx: Prisma.TransactionClient,
    actorId: string,
    userId: string,
  ): Promise<void> {
    const open = await tx.apiToken.findMany({ where: { userId, revokedAt: null } });
    if (open.length === 0) return;
    const revokedAt = this.clock.now();
    await tx.apiToken.updateMany({
      where: { userId, revokedAt: null, id: { in: open.map((row) => row.id) } },
      data: { revokedAt },
    });
    for (const row of open) {
      await this.audit.record(tx, {
        actorId,
        action: 'API_TOKEN_REVOKED',
        entityType: 'ApiToken',
        entityId: row.id,
        before: { ...auditView(row), revokedAt: null },
        after: { ...auditView(row), revokedAt: revokedAt.toISOString() },
      });
    }
  }

  /** The writer behind a token, or null when it is unknown, revoked, or its account no longer qualifies. */
  async authenticate(secret: string): Promise<AuthUser | null> {
    const row = await this.prisma.apiToken.findUnique({
      where: { tokenHash: hashToken(secret) },
      include: { user: true },
    });
    if (!row || row.revokedAt !== null) return null;
    const { user } = row;
    if (!user.isActive || user.role !== 'WRITER' || user.id !== row.userId) return null;
    await this.touch(row);
    return {
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
      sessionId: null,
      tokenId: row.id,
    };
  }

  /** Best-effort `lastUsedAt`: skipped inside the interval, and a failed write never fails the request. */
  private async touch(row: ApiTokenRow): Promise<void> {
    const now = this.clock.now();
    if (row.lastUsedAt && now.getTime() - row.lastUsedAt.getTime() < API_TOKEN_TOUCH_INTERVAL_MS) {
      return;
    }
    try {
      await this.prisma.apiToken.updateMany({
        where: {
          id: row.id,
          OR: [
            { lastUsedAt: null },
            { lastUsedAt: { lt: new Date(now.getTime() - API_TOKEN_TOUCH_INTERVAL_MS) } },
          ],
        },
        data: { lastUsedAt: now },
      });
    } catch (error) {
      this.logger.warn(`Could not record the use of token ${row.id}: ${String(error)}`);
    }
  }
}
