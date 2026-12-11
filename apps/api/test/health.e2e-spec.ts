import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createTestApp } from './support/http';

describe('Health (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers the liveness probe at /health without a session', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect((res.body as { status: string }).status).toBe('ok');
  });

  it('answers the readiness probe at /health/ready after pinging the database', async () => {
    const res = await request(app.getHttpServer()).get('/health/ready').expect(200);
    const body = res.body as { status: string; info: { database: { status: string } } };
    expect(body.status).toBe('ok');
    expect(body.info.database.status).toBe('up');
  });
});
