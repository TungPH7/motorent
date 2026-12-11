import type { NestExpressApplication } from '@nestjs/platform-express';
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';
import request from 'supertest';
import { PrismaService } from '../src/database/prisma.service';
import { clientIp, createTestApp, csrf, loginAgent } from './support/http';
import { seedUser } from './support/seed-user';

const run = promisify(execFile);
const API_ROOT = join(__dirname, '..');
const TSX = join(API_ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs');

/** Runs `pnpm user:reset-password` (the script itself, through tsx) against this file's database. */
async function resetPassword(
  databaseUrl: string,
  username: string,
  password: string,
): Promise<{ code: number; output: string }> {
  try {
    const { stdout, stderr } = await run(
      process.execPath,
      [TSX, join(API_ROOT, 'prisma', 'reset-password.ts')],
      {
        cwd: API_ROOT,
        env: {
          ...process.env,
          DATABASE_URL: databaseUrl,
          RESET_USERNAME: username,
          RESET_PASSWORD: password,
        },
      },
    );
    return { code: 0, output: stdout + stderr };
  } catch (error) {
    const failed = error as { code?: number; stdout?: string; stderr?: string };
    return { code: failed.code ?? -1, output: `${failed.stdout ?? ''}${failed.stderr ?? ''}` };
  }
}

describe('user:reset-password (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let databaseUrl: string;
  let ownerId: string;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    ownerId = (
      await seedUser(prisma, { username: 'chu', password: 'forgotten-pass-1', role: 'OWNER' })
    ).id;
    const rows = await prisma.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`;
    const url = new URL(process.env.DATABASE_URL ?? '');
    url.pathname = `/${rows[0]?.name ?? ''}`;
    databaseUrl = url.toString();
  }, 60_000);

  afterAll(async () => {
    await app.close();
  });

  const signIn = (username: string, password: string) =>
    request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set(csrf)
      .set('X-Forwarded-For', clientIp())
      .send({ username, password });

  it('lets a locked-out owner back in and ends every old session', async () => {
    const oldDevice = await loginAgent(app, 'chu', 'forgotten-pass-1');

    const result = await resetPassword(databaseUrl, ' Chu ', 'brand-new-pass-1');
    expect(result).toMatchObject({ code: 0 });
    expect(result.output).toContain('Password of "chu" reset');

    await signIn('chu', 'brand-new-pass-1').expect(200);
    await signIn('chu', 'forgotten-pass-1').expect(401);
    await oldDevice.get('/api/v1/auth/me').expect(401);
    const audit = await prisma.auditLog.findFirst({
      where: { action: 'USER_PASSWORD_RESET', entityId: ownerId },
    });
    expect(audit).toMatchObject({ actorId: ownerId, entityType: 'User' });
  }, 60_000);

  it('refuses an unknown account or a short password, and changes nothing', async () => {
    expect(await resetPassword(databaseUrl, 'nobody', 'brand-new-pass-2')).toMatchObject({
      code: 1,
    });
    const short = await resetPassword(databaseUrl, 'chu', 'short');
    expect(short.code).toBe(1);
    expect(short.output).toContain('RESET_PASSWORD');
    await signIn('chu', 'brand-new-pass-1').expect(200);
  }, 60_000);
});
