import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { createHash } from 'node:crypto';
import { Clock } from '../../common/clock/clock';
import { PrismaService } from '../../database/prisma.service';
import { SessionsService } from './sessions.service';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const DAY_MS = 24 * 60 * 60 * 1000;
const T0 = new Date('2026-12-12T08:00:00.000Z');

function liveSession(overrides: Record<string, unknown> = {}) {
  return {
    id: 's1',
    userId: 'u1',
    refreshTokenHash: sha256('current-secret'),
    previousRefreshTokenHash: null as string | null,
    rotatedAt: null as Date | null,
    revokedAt: null as Date | null,
    expiresAt: new Date(T0.getTime() + 10 * DAY_MS),
    user: { id: 'u1', username: 'lan', displayName: 'Lan', role: 'STAFF', isActive: true },
    ...overrides,
  };
}

function refreshCode(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => 'resolved',
    (e: unknown) =>
      e instanceof UnauthorizedException ? (e.getResponse() as { code?: string }).code : e,
  );
}

describe('SessionsService', () => {
  let service: SessionsService;
  let now: Date;
  const prisma = {
    session: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    now = T0;
    prisma.session.update.mockResolvedValue({});
    prisma.session.updateMany.mockResolvedValue({ count: 1 });
    const moduleRef = await Test.createTestingModule({
      providers: [
        SessionsService,
        { provide: PrismaService, useValue: prisma },
        { provide: Clock, useValue: { now: () => now } },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) =>
              ({ 'app.sessionTtlDays': 30, 'app.refreshGraceSeconds': 30 })[key],
          },
        },
      ],
    }).compile();
    service = moduleRef.get(SessionsService);
  });

  describe('create', () => {
    it('stores only the hash of the secret and returns "<sessionId>.<secret>"', async () => {
      prisma.session.create.mockResolvedValue({ id: 's1' });
      const { sessionId, refreshToken } = await service.create('u1', 'Safari');
      const [idPart, secret] = refreshToken.split('.');
      expect(sessionId).toBe('s1');
      expect(idPart).toBe('s1');
      expect(secret).toMatch(/^[A-Za-z0-9_-]{43}$/);
      const data = (prisma.session.create.mock.calls[0] as [{ data: Record<string, unknown> }])[0]
        .data;
      expect(data).toMatchObject({
        userId: 'u1',
        userAgent: 'Safari',
        refreshTokenHash: sha256(secret ?? ''),
        expiresAt: new Date(T0.getTime() + 30 * DAY_MS),
      });
      expect(JSON.stringify(data)).not.toContain(secret);
    });
  });

  describe('rotate', () => {
    it('rotates: returns a new token and stores the old hash as previous', async () => {
      prisma.session.findUnique.mockResolvedValue(liveSession());
      const result = await service.rotate('s1.current-secret');
      expect(result.userId).toBe('u1');
      expect(result.sessionId).toBe('s1');
      expect(result.refreshToken).toMatch(/^s1\.[A-Za-z0-9_-]{43}$/);
      const call = prisma.session.updateMany.mock.calls[0] as [
        { where: Record<string, unknown>; data: Record<string, unknown> },
      ];
      expect(call[0].where).toEqual({ id: 's1', refreshTokenHash: sha256('current-secret') });
      expect(call[0].data).toMatchObject({
        refreshTokenHash: sha256(result.refreshToken?.split('.')[1] ?? ''),
        previousRefreshTokenHash: sha256('current-secret'),
        rotatedAt: T0,
      });
    });

    it('slides expiresAt to now + SESSION_TTL_DAYS on each rotation', async () => {
      prisma.session.findUnique.mockResolvedValue(liveSession());
      now = new Date(T0.getTime() + 5 * DAY_MS);
      await service.rotate('s1.current-secret');
      const call = prisma.session.updateMany.mock.calls[0] as [{ data: Record<string, unknown> }];
      expect(call[0].data.expiresAt).toEqual(new Date(now.getTime() + 30 * DAY_MS));
    });

    it('within REFRESH_GRACE_SECONDS after a rotation, accepts the previous token without rotating again', async () => {
      prisma.session.findUnique.mockResolvedValue(
        liveSession({
          refreshTokenHash: sha256('newer-secret'),
          previousRefreshTokenHash: sha256('current-secret'),
          rotatedAt: T0,
        }),
      );
      now = new Date(T0.getTime() + 29_000);
      await expect(service.rotate('s1.current-secret')).resolves.toEqual({
        userId: 'u1',
        sessionId: 's1',
        refreshToken: null,
      });
      const rotations = (
        prisma.session.updateMany.mock.calls as [{ data: Record<string, unknown> }][]
      ).filter(([args]) => 'rotatedAt' in args.data);
      expect(rotations).toHaveLength(0);
    });

    it('treats a token rotated by a parallel request a moment ago as within the grace window', async () => {
      prisma.session.findUnique.mockResolvedValueOnce(liveSession()).mockResolvedValueOnce(
        liveSession({
          refreshTokenHash: sha256('parallel-secret'),
          previousRefreshTokenHash: sha256('current-secret'),
          rotatedAt: T0,
        }),
      );
      prisma.session.updateMany.mockResolvedValueOnce({ count: 0 });
      await expect(service.rotate('s1.current-secret')).resolves.toMatchObject({
        refreshToken: null,
      });
    });

    it('keeps the session when the answer to a refresh was lost', async () => {
      // "current-secret" was rotated to "newer-secret", but that answer never reached the device.
      prisma.session.findUnique.mockResolvedValue(
        liveSession({
          refreshTokenHash: sha256('newer-secret'),
          previousRefreshTokenHash: sha256('current-secret'),
          rotatedAt: T0,
        }),
      );
      now = new Date(T0.getTime() + 31_000);
      const result = await service.rotate('s1.current-secret');
      expect(result).toMatchObject({ userId: 'u1', sessionId: 's1' });
      const [sessionId, secret] = result.refreshToken?.split('.') ?? [];
      expect(sessionId).toBe('s1');
      expect(secret).toBeTruthy();
      expect(prisma.session.updateMany).toHaveBeenCalledWith({
        where: { id: 's1', refreshTokenHash: sha256('newer-secret') },
        data: {
          refreshTokenHash: sha256(secret ?? ''),
          previousRefreshTokenHash: sha256('current-secret'),
          rotatedAt: now,
          expiresAt: new Date(now.getTime() + 30 * DAY_MS),
          lastUsedAt: now,
        },
      });
      expect(prisma.session.updateMany).not.toHaveBeenCalledWith(
        expect.objectContaining({ data: { revokedAt: now } }),
      );
    });

    it('revokes the session when a token the device was given comes back after a newer one', async () => {
      // After the re-rotation above: "lost-secret" (the answer that never arrived) is now unknown.
      prisma.session.findUnique.mockResolvedValue(
        liveSession({
          refreshTokenHash: sha256('third-secret'),
          previousRefreshTokenHash: sha256('current-secret'),
          rotatedAt: T0,
        }),
      );
      now = new Date(T0.getTime() + 60_000);
      await expect(refreshCode(service.rotate('s1.lost-secret'))).resolves.toBe(
        'AUTH_REFRESH_INVALID',
      );
      expect(prisma.session.updateMany).toHaveBeenCalledWith({
        where: { id: 's1', revokedAt: null },
        data: { revokedAt: now },
      });
    });

    it('rejects an unknown secret for a live session and revokes it (stolen token)', async () => {
      prisma.session.findUnique.mockResolvedValue(liveSession());
      await expect(refreshCode(service.rotate('s1.guessed-secret'))).resolves.toBe(
        'AUTH_REFRESH_INVALID',
      );
      expect(prisma.session.updateMany).toHaveBeenCalledWith({
        where: { id: 's1', revokedAt: null },
        data: { revokedAt: T0 },
      });
    });

    it('rejects an expired or revoked session without touching it', async () => {
      for (const session of [
        liveSession({ expiresAt: T0 }),
        liveSession({ revokedAt: new Date(T0.getTime() - 1000) }),
      ]) {
        prisma.session.findUnique.mockResolvedValue(session);
        await expect(refreshCode(service.rotate('s1.current-secret'))).resolves.toBe(
          'AUTH_REFRESH_INVALID',
        );
      }
      expect(prisma.session.updateMany).not.toHaveBeenCalled();
      expect(prisma.session.update).not.toHaveBeenCalled();
    });

    it('rejects a malformed token or an unknown session', async () => {
      prisma.session.findUnique.mockResolvedValue(null);
      for (const token of ['', 'no-dot', '.secret', 's1.', 'missing.secret']) {
        await expect(refreshCode(service.rotate(token))).resolves.toBe('AUTH_REFRESH_INVALID');
      }
    });

    it('rejects the session of a disabled account', async () => {
      prisma.session.findUnique.mockResolvedValue(
        liveSession({ user: { ...liveSession().user, isActive: false } }),
      );
      await expect(refreshCode(service.rotate('s1.current-secret'))).resolves.toBe(
        'AUTH_REFRESH_INVALID',
      );
    });
  });

  describe('findActive', () => {
    it('looks for a session that is neither revoked nor expired', async () => {
      prisma.session.findFirst.mockResolvedValue({ user: liveSession().user });
      await expect(service.findActive('s1')).resolves.toEqual({ user: liveSession().user });
      expect(prisma.session.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 's1', revokedAt: null, expiresAt: { gt: T0 } },
        }),
      );
    });
  });

  describe('revokeAllForUser', () => {
    it('revokes every live session of the user', async () => {
      await service.revokeAllForUser('u1');
      expect(prisma.session.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u1', revokedAt: null },
        data: { revokedAt: T0 },
      });
    });
  });
});
