import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { PrismaService } from '../src/database/prisma.service';
import { clientIp, cookieValue, createTestApp, csrf, loginAgent, setCookies } from './support/http';
import { seedUser } from './support/seed-user';

const LOGIN = '/api/v1/auth/login';

describe('Auth (e2e)', () => {
  let app: NestExpressApplication;
  let server: ReturnType<NestExpressApplication['getHttpServer']>;

  const login = (body: object, ip = clientIp()) =>
    request(server).post(LOGIN).set(csrf).set('X-Forwarded-For', ip).send(body);

  beforeAll(async () => {
    app = await createTestApp();
    server = app.getHttpServer();
    const prisma = app.get(PrismaService);
    await seedUser(prisma, {
      username: 'lan',
      password: 'staff-password-1',
      role: 'STAFF',
      displayName: 'Lan',
    });
    await seedUser(prisma, {
      username: 'khoa',
      password: 'staff-password-2',
      role: 'STAFF',
      isActive: false,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('logs in with a phone-typed username and sets both cookies', async () => {
    const res = await login({ username: ' Lan ', password: 'staff-password-1' }).expect(200);
    expect(res.body).toEqual({
      id: expect.any(String) as unknown,
      username: 'lan',
      displayName: 'Lan',
      role: 'STAFF',
    });
    const cookies = setCookies(res);
    expect(cookies.find((c) => c.startsWith('mr_at='))).toMatch(
      /Max-Age=900;.*Path=\/api;.*HttpOnly.*SameSite=Strict/,
    );
    expect(cookies.find((c) => c.startsWith('mr_rt='))).toMatch(
      /Max-Age=2592000;.*Path=\/api\/v1\/auth;.*HttpOnly.*SameSite=Strict/,
    );
  });

  it('gives the same answer for a wrong password and an unknown user', async () => {
    for (const body of [
      { username: 'lan', password: 'wrong' },
      { username: 'nobody', password: 'wrong' },
    ]) {
      const res = await login(body).expect(401);
      expect(JSON.parse(res.text)).toMatchObject({ code: 'AUTH_INVALID_CREDENTIALS' });
    }
  });

  it('refuses a disabled account with AUTH_ACCOUNT_DISABLED', async () => {
    const res = await login({ username: 'khoa', password: 'staff-password-2' }).expect(403);
    expect(JSON.parse(res.text)).toMatchObject({ code: 'AUTH_ACCOUNT_DISABLED' });
  });

  it('answers a malformed body with VALIDATION_FAILED and the field names', async () => {
    const res = await login({ username: 'l a', password: '' }).expect(400);
    expect(JSON.parse(res.text)).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [
        { field: 'username', message: 'usernameFormat' },
        { field: 'password', message: 'too_small' },
      ],
    });
  });

  it('refuses a POST without the CSRF header', async () => {
    const res = await request(server)
      .post(LOGIN)
      .set('X-Forwarded-For', clientIp())
      .send({ username: 'lan', password: 'x' })
      .expect(403);
    expect(JSON.parse(res.text)).toMatchObject({ code: 'CSRF_HEADER_MISSING' });
  });

  it('answers /me with the session user, and 401 AUTH_REQUIRED without a cookie', async () => {
    const agent = await loginAgent(app, 'lan', 'staff-password-1');
    const me = await agent.get('/api/v1/auth/me').expect(200);
    expect(me.body).toMatchObject({ username: 'lan', displayName: 'Lan', role: 'STAFF' });
    const res = await request(server).get('/api/v1/auth/me').expect(401);
    expect(JSON.parse(res.text)).toMatchObject({ code: 'AUTH_REQUIRED' });
  });

  it('keeps two devices signed in at once', async () => {
    const phone = await loginAgent(app, 'lan', 'staff-password-1');
    const laptop = await loginAgent(app, 'lan', 'staff-password-1');
    await phone.post('/api/v1/auth/refresh').set(csrf).expect(204);
    await laptop.post('/api/v1/auth/refresh').set(csrf).expect(204);
    await phone.get('/api/v1/auth/me').expect(200);
    await laptop.get('/api/v1/auth/me').expect(200);
  });

  it('lets a second tab refresh with the old cookie right after the first tab rotated it', async () => {
    const res = await login({ username: 'lan', password: 'staff-password-1' }).expect(200);
    const oldRefresh = cookieValue(setCookies(res), 'mr_rt');
    expect(oldRefresh).toBeDefined();
    await request(server)
      .post('/api/v1/auth/refresh')
      .set(csrf)
      .set('Cookie', `mr_rt=${oldRefresh}`)
      .expect(204);
    const second = await request(server)
      .post('/api/v1/auth/refresh')
      .set(csrf)
      .set('Cookie', `mr_rt=${oldRefresh}`)
      .expect(204);
    const cookies = setCookies(second);
    expect(cookies.some((c) => c.startsWith('mr_at='))).toBe(true);
    expect(cookies.some((c) => c.startsWith('mr_rt='))).toBe(false);
  });

  it('logs out: clears cookies, and the old refresh cookie no longer works', async () => {
    const res = await login({ username: 'lan', password: 'staff-password-1' }).expect(200);
    const refresh = cookieValue(setCookies(res), 'mr_rt');
    const out = await request(server)
      .post('/api/v1/auth/logout')
      .set(csrf)
      .set('Cookie', `mr_rt=${refresh}`)
      .expect(204);
    const cleared = setCookies(out);
    expect(cleared.find((c) => c.startsWith('mr_at='))).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect(cleared.find((c) => c.startsWith('mr_rt='))).toMatch(/Expires=Thu, 01 Jan 1970/);
    const again = await request(server)
      .post('/api/v1/auth/refresh')
      .set(csrf)
      .set('Cookie', `mr_rt=${refresh}`)
      .expect(401);
    expect(JSON.parse(again.text)).toMatchObject({ code: 'AUTH_REFRESH_INVALID' });
  });

  it('answers a refresh without a cookie with AUTH_REFRESH_INVALID', async () => {
    const res = await request(server).post('/api/v1/auth/refresh').set(csrf).expect(401);
    expect(JSON.parse(res.text)).toMatchObject({ code: 'AUTH_REFRESH_INVALID' });
  });

  it('keeps the helmet headers', async () => {
    const res = await request(server).get('/health').expect(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('answers the 6th login attempt in a minute from one client with 429 RATE_LIMITED', async () => {
    const ip = clientIp();
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await login({ username: 'lan', password: 'wrong' }, ip).expect(401);
    }
    const res = await login({ username: 'lan', password: 'wrong' }, ip).expect(429);
    expect(JSON.parse(res.text)).toMatchObject({ code: 'RATE_LIMITED' });
    // Another client behind the same proxy is not blocked.
    await login({ username: 'lan', password: 'wrong' }).expect(401);
  });
});
