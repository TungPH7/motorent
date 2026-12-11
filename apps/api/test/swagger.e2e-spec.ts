import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createTestApp } from './support/http';
import { setupSwagger } from './../src/setup-swagger';

describe('Swagger (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp(setupSwagger);
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves the OpenAPI document at /docs-json', async () => {
    const res = await request(app.getHttpServer()).get('/docs-json').expect(200);
    const body = res.body as {
      openapi: string;
      info: { title: string };
      paths: Record<string, unknown>;
    };
    expect(body.openapi).toMatch(/^3\./);
    expect(body.info.title).toBeDefined();
    // Paths come from the decorators (no CLI plugin needed in ts-jest).
    expect(Object.keys(body.paths)).toContain('/health');
  });
});
