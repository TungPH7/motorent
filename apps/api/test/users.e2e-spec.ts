import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { PrismaService } from '../src/database/prisma.service';
import { clientIp, createTestApp, csrf, loginAgent } from './support/http';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;

describe('Users (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let owner: Agent;
  let staff: Agent;
  let ownerId: string;
  let hoaId: string;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    ownerId = (
      await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' })
    ).id;
    hoaId = (
      await seedUser(prisma, { username: 'hoa', password: 'staff-password-1', role: 'STAFF' })
    ).id;
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    staff = await loginAgent(app, 'hoa', 'staff-password-1');
  });

  afterAll(async () => {
    await app.close();
  });

  const signIn = (username: string, password: string) =>
    request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set(csrf)
      .set('X-Forwarded-For', clientIp())
      .send({ username, password });

  it('refuses staff with 403 FORBIDDEN', async () => {
    const res = await staff.get('/api/v1/users').expect(403);
    expect(JSON.parse(res.text)).toMatchObject({ code: 'FORBIDDEN' });
  });

  it('lists accounts for the owner, oldest first, without password hashes', async () => {
    const res = await owner.get('/api/v1/users').expect(200);
    const body = res.body as { data: { username: string }[] };
    expect(body.data.map((u) => u.username)).toEqual(['chu', 'hoa']);
    expect(res.text).not.toMatch(/passwordHash/);
  });

  it('lets the owner create a staff account that can then sign in', async () => {
    const res = await owner
      .post('/api/v1/users')
      .set(csrf)
      .send({ username: 'Minh', displayName: 'Minh', password: 'minh-password-1', role: 'STAFF' })
      .expect(201);
    expect(res.body).toMatchObject({ username: 'minh', role: 'STAFF', isActive: true });
    expect(res.body).not.toHaveProperty('passwordHash');
    await loginAgent(app, 'minh', 'minh-password-1');
  });

  it('creates a writer account that can sign in', async () => {
    const res = await owner
      .post('/api/v1/users')
      .set(csrf)
      .send({ username: 'viet', displayName: 'Viet', password: 'viet-password-1', role: 'WRITER' })
      .expect(201);
    expect(res.body).toMatchObject({ username: 'viet', role: 'WRITER', isActive: true });
    await loginAgent(app, 'viet', 'viet-password-1');
  });

  it('treats "MINH " as the taken name "minh"', async () => {
    const res = await owner
      .post('/api/v1/users')
      .set(csrf)
      .send({ username: 'MINH ', displayName: 'X', password: 'minh-password-1', role: 'STAFF' })
      .expect(409);
    expect(JSON.parse(res.text)).toMatchObject({
      code: 'CONFLICT_USERNAME_TAKEN',
      errors: [{ field: 'username', message: 'CONFLICT_USERNAME_TAKEN' }],
    });
  });

  it('refuses a password shorter than 12 characters', async () => {
    const res = await owner
      .post('/api/v1/users')
      .set(csrf)
      .send({ username: 'tuan', displayName: 'Tuan', password: 'short', role: 'STAFF' })
      .expect(400);
    expect(JSON.parse(res.text)).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [{ field: 'password', message: 'too_small' }],
    });
  });

  it('refuses to disable or demote the last active owner', async () => {
    for (const body of [{ isActive: false }, { role: 'STAFF' }]) {
      const res = await owner.patch(`/api/v1/users/${ownerId}`).set(csrf).send(body).expect(409);
      expect(JSON.parse(res.text)).toMatchObject({ code: 'OWNER_REQUIRED' });
    }
  });

  it('answers an unknown account with 404 NOT_FOUND', async () => {
    const res = await owner
      .patch('/api/v1/users/does-not-exist')
      .set(csrf)
      .send({ displayName: 'X' })
      .expect(404);
    expect(JSON.parse(res.text)).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('signs a disabled staff member out at their next request', async () => {
    await owner.patch(`/api/v1/users/${hoaId}`).set(csrf).send({ isActive: false }).expect(200);
    await staff.get('/api/v1/auth/me').expect(401);
    await staff.post('/api/v1/auth/refresh').set(csrf).expect(401);
  });

  it('applies a role change at the next request', async () => {
    const created = await owner
      .post('/api/v1/users')
      .set(csrf)
      .send({ username: 'anh', displayName: 'Anh', password: 'anh-password-1', role: 'OWNER' })
      .expect(201);
    const anh = await loginAgent(app, 'anh', 'anh-password-1');
    await anh.get('/api/v1/users').expect(200);
    await owner
      .patch(`/api/v1/users/${(created.body as { id: string }).id}`)
      .set(csrf)
      .send({ role: 'STAFF' })
      .expect(200);
    await anh.get('/api/v1/users').expect(403);
  });

  it('resets a password: the old one stops working, the new one works', async () => {
    const created = await owner
      .post('/api/v1/users')
      .set(csrf)
      .send({ username: 'binh', displayName: 'Binh', password: 'binh-password-1', role: 'STAFF' })
      .expect(201);
    const binh = await loginAgent(app, 'binh', 'binh-password-1');
    await owner
      .post(`/api/v1/users/${(created.body as { id: string }).id}/password`)
      .set(csrf)
      .send({ password: 'binh-password-2' })
      .expect(204);
    await binh.get('/api/v1/auth/me').expect(401);
    await signIn('binh', 'binh-password-1').expect(401);
    await signIn('binh', 'binh-password-2').expect(200);
  });

  it('writes an audit row without the password hash', async () => {
    const row = await prisma.auditLog.findFirstOrThrow({
      where: { action: 'USER_CREATED' },
      orderBy: { createdAt: 'desc' },
    });
    expect(row).toMatchObject({ actorId: ownerId, entityType: 'User', before: null });
    expect(JSON.stringify(row.after)).not.toMatch(/passwordHash|password/);
    const reset = await prisma.auditLog.findFirstOrThrow({
      where: { action: 'USER_PASSWORD_RESET' },
    });
    expect(JSON.stringify(reset)).not.toMatch(/argon2|binh-password/);
  });
});
