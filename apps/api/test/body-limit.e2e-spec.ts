import type { NestExpressApplication } from '@nestjs/platform-express';
import { JSON_BODY_LIMIT_BYTES } from '../src/setup-app';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedUser } from './support/seed-user';

const EXPRESS_DEFAULT_LIMIT_BYTES = 100 * 1024;
const TOO_LARGE_STATUS = 413;

describe('JSON body limit (e2e)', () => {
  let app: NestExpressApplication;
  let owner: Awaited<ReturnType<typeof loginAgent>>;

  beforeAll(async () => {
    app = await createTestApp();
    await seedUser(app.get(PrismaService), {
      username: 'chu',
      password: 'owner-password-1',
      role: 'OWNER',
    });
    owner = await loginAgent(app, 'chu', 'owner-password-1');
  }, 120_000);

  afterAll(async () => {
    await app.close();
  });

  const sendOf = (bytes: number) =>
    owner
      .post('/api/v1/users')
      .set(csrf)
      .send({ displayName: 'x'.repeat(bytes) });

  it('takes a body past the 100 KB default of Express', async () => {
    const response = await sendOf(EXPRESS_DEFAULT_LIMIT_BYTES + 1024);
    expect(response.status).not.toBe(TOO_LARGE_STATUS);
  });

  it('refuses a body past the limit with 413', async () => {
    const response = await sendOf(JSON_BODY_LIMIT_BYTES + 1024);
    expect(response.status).toBe(TOO_LARGE_STATUS);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.body).toMatchObject({ status: TOO_LARGE_STATUS, code: 'PAYLOAD_TOO_LARGE' });
  });
});
