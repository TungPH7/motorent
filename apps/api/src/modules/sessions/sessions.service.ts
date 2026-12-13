import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { Role } from '@motorent/contracts/roles';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { Clock } from '../../common/clock/clock';
import { PrismaService } from '../../database/prisma.service';

/** Bytes of randomness in the secret part of a refresh token (256 bits). */
const SECRET_BYTES = 32;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface SessionOwner {
  id: string;
  username: string;
  displayName: string;
  role: Role;
  isActive: boolean;
}

export interface RotateResult {
  userId: string;
  sessionId: string;
  /** The new refresh token, or null when an already rotated token came back inside the grace window. */
  refreshToken: string | null;
}

const OWNER_SELECT = {
  id: true,
  username: true,
  displayName: true,
  role: true,
  isActive: true,
} as const;

function hashSecret(secret: string): string {
  return createHash('sha256').update(secret).digest('hex');
}

function sameHash(a: string, b: string | null): boolean {
  if (b === null || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

function newSecret(): string {
  return randomBytes(SECRET_BYTES).toString('base64url');
}

/** Splits `<sessionId>.<secret>`; null when either part is missing. */
function parseToken(token: string): { sessionId: string; secret: string } | null {
  const dot = token.indexOf('.');
  if (dot <= 0 || dot === token.length - 1) return null;
  return { sessionId: token.slice(0, dot), secret: token.slice(dot + 1) };
}

function invalidRefresh(): UnauthorizedException {
  return new UnauthorizedException({
    code: ERROR_CODES.AUTH_REFRESH_INVALID,
    message: 'Refresh token is invalid.',
  });
}

/**
 * Per-device sessions. A refresh token is `<sessionId>.<secret>`; only sha256(secret) is stored
 * (the secret is random, so a fast hash is enough — OWASP Password Storage Cheat Sheet).
 * Each refresh rotates the secret. The previous hash stays valid for REFRESH_GRACE_SECONDS so two tabs
 * refreshing at once both succeed. After that window the previous token rotates the session again
 * (the answer to a refresh was lost on the way); any older secret revokes the session (token reuse).
 */
@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly config: ConfigService,
  ) {}

  private expiresFrom(now: Date): Date {
    return new Date(now.getTime() + this.config.get<number>('app.sessionTtlDays', 30) * DAY_MS);
  }

  async create(
    userId: string,
    userAgent: string | null,
  ): Promise<{ sessionId: string; refreshToken: string }> {
    const now = this.clock.now();
    const secret = newSecret();
    const { id } = await this.prisma.session.create({
      data: {
        userId,
        userAgent,
        refreshTokenHash: hashSecret(secret),
        expiresAt: this.expiresFrom(now),
        lastUsedAt: now,
      },
      select: { id: true },
    });
    return { sessionId: id, refreshToken: `${id}.${secret}` };
  }

  async rotate(refreshToken: string): Promise<RotateResult> {
    const parsed = parseToken(refreshToken);
    if (!parsed) throw invalidRefresh();
    const now = this.clock.now();
    const session = await this.prisma.session.findUnique({
      where: { id: parsed.sessionId },
      include: { user: { select: OWNER_SELECT } },
    });
    if (!session || session.revokedAt !== null || session.expiresAt <= now) {
      throw invalidRefresh();
    }
    if (!session.user.isActive) throw invalidRefresh();

    const hash = hashSecret(parsed.secret);
    if (sameHash(hash, session.refreshTokenHash)) {
      // Conditional on the current hash: of two parallel refreshes with the same token, only one rotates.
      const refreshed = await this.replaceSecret(session, session.refreshTokenHash, now);
      if (refreshed !== null) return refreshed;
      // The other request won; it stored this token's hash as the previous one.
      const latest = await this.prisma.session.findUnique({ where: { id: session.id } });
      if (latest && this.withinGrace(hash, latest, now)) {
        return { userId: session.userId, sessionId: session.id, refreshToken: null };
      }
      throw invalidRefresh();
    }

    if (this.withinGrace(hash, session, now)) {
      return { userId: session.userId, sessionId: session.id, refreshToken: null };
    }

    if (sameHash(hash, session.previousRefreshTokenHash)) {
      // The answer to the last rotation never reached the device, which still holds this token:
      // rotate again rather than sign it out. The lost token is no longer accepted.
      const refreshed = await this.replaceSecret(session, hash, now);
      if (refreshed !== null) return refreshed;
      const latest = await this.prisma.session.findUnique({ where: { id: session.id } });
      if (latest && this.withinGrace(hash, latest, now)) {
        return { userId: session.userId, sessionId: session.id, refreshToken: null };
      }
      throw invalidRefresh();
    }

    await this.revoke(session.id);
    throw invalidRefresh();
  }

  /**
   * Gives the session a new secret, keeping `previousHash` valid for the grace window; null when
   * another request changed the secret first.
   */
  private async replaceSecret(
    session: { id: string; userId: string; refreshTokenHash: string },
    previousHash: string,
    now: Date,
  ): Promise<RotateResult | null> {
    const secret = newSecret();
    const { count } = await this.prisma.session.updateMany({
      where: { id: session.id, refreshTokenHash: session.refreshTokenHash },
      data: {
        refreshTokenHash: hashSecret(secret),
        previousRefreshTokenHash: previousHash,
        rotatedAt: now,
        expiresAt: this.expiresFrom(now),
        lastUsedAt: now,
      },
    });
    if (count !== 1) return null;
    return {
      userId: session.userId,
      sessionId: session.id,
      refreshToken: `${session.id}.${secret}`,
    };
  }

  private withinGrace(
    hash: string,
    session: {
      previousRefreshTokenHash: string | null;
      rotatedAt: Date | null;
      revokedAt: Date | null;
    },
    now: Date,
  ): boolean {
    if (session.revokedAt !== null || session.rotatedAt === null) return false;
    const graceMs = this.config.get<number>('app.refreshGraceSeconds', 30) * 1000;
    return (
      sameHash(hash, session.previousRefreshTokenHash) &&
      now.getTime() - session.rotatedAt.getTime() <= graceMs
    );
  }

  /** Revokes the session the refresh token names, if the token belongs to it (sign-out). */
  async revokeByRefreshToken(refreshToken: string): Promise<void> {
    const parsed = parseToken(refreshToken);
    if (!parsed) return;
    const session = await this.prisma.session.findUnique({ where: { id: parsed.sessionId } });
    if (!session) return;
    const hash = hashSecret(parsed.secret);
    if (
      sameHash(hash, session.refreshTokenHash) ||
      sameHash(hash, session.previousRefreshTokenHash)
    ) {
      await this.revoke(session.id);
    }
  }

  async revoke(sessionId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: this.clock.now() },
    });
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: this.clock.now() },
    });
  }

  /** The live session and its owner, or null when it is revoked, expired or unknown. */
  async findActive(sessionId: string): Promise<{ user: SessionOwner } | null> {
    return this.prisma.session.findFirst({
      where: { id: sessionId, revokedAt: null, expiresAt: { gt: this.clock.now() } },
      select: { user: { select: OWNER_SELECT } },
    });
  }
}
