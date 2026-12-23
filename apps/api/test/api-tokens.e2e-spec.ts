import type { NestExpressApplication } from '@nestjs/platform-express';
import type { ApiToken, CreatedApiToken } from '@motorent/contracts/api-tokens';
import type { Article } from '@motorent/contracts/articles';
import { createHash } from 'node:crypto';
import request from 'supertest';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string };

const WRITER_PASSWORD = 'writer-password-1';

function doc(text: string): unknown {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

const draft = { title: 'Title', slug: '', description: '', body: doc('Hello') };

describe('Writer API tokens (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let owner: Agent;
  let writerId: string;
  let staffId: string;

  const tokensPath = (userId: string) => `/api/v1/users/${userId}/tokens`;
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
  const http = () => request(app.getHttpServer());

  /** A fresh writer account, so a test can disable it or change its role without touching others. */
  const newWriter = async (name: string): Promise<string> =>
    (await seedUser(prisma, { username: name, password: WRITER_PASSWORD, role: 'WRITER' })).id;

  const issue = async (userId: string, name = 'Agent'): Promise<CreatedApiToken> =>
    (await owner.post(tokensPath(userId)).set(csrf).send({ name }).expect(201))
      .body as CreatedApiToken;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' });
    staffId = (
      await seedUser(prisma, { username: 'hoa', password: 'staff-password-1', role: 'STAFF' })
    ).id;
    writerId = await newWriter('viet');
    owner = await loginAgent(app, 'chu', 'owner-password-1');
  }, 120_000);

  afterAll(async () => {
    await app.close();
  });

  it("lets a writer's token draft but not publish", async () => {
    const created = await issue(writerId);
    expect(created.token.startsWith('mrw_')).toBe(true);
    expect(created.prefix).toBe(created.token.slice(0, 8));
    expect(created).toMatchObject({ name: 'Agent', lastUsedAt: null, revokedAt: null });
    const row = await prisma.apiToken.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.tokenHash).toBe(createHash('sha256').update(created.token).digest('hex'));

    const me = await http().get('/api/v1/auth/me').set(bearer(created.token)).expect(200);
    expect(me.body).toMatchObject({ id: writerId, role: 'WRITER' });

    const made = await http()
      .post('/api/v1/articles')
      .set(bearer(created.token))
      .set(csrf)
      .send({ target: { kind: 'GUIDE' }, locale: 'vi', draft })
      .expect(201);
    const article = made.body as Article;
    await http()
      .put(`/api/v1/articles/${article.id}/translations/vi`)
      .set(bearer(created.token))
      .set(csrf)
      .send({ baseRevision: 1, ...draft, title: 'Changed' })
      .expect(200);

    await http()
      .post(`/api/v1/articles/${article.id}/translations/vi/publish`)
      .set(bearer(created.token))
      .set(csrf)
      .expect(403);
    await http().put('/api/v1/settings').set(bearer(created.token)).set(csrf).send({}).expect(403);
  });

  it('refuses a state-changing token request without the csrf header', async () => {
    const created = await issue(writerId);
    const res = await http()
      .post('/api/v1/articles')
      .set(bearer(created.token))
      .send({ target: { kind: 'GUIDE' }, locale: 'vi', draft })
      .expect(403);
    expect((res.body as Problem).code).toBe('CSRF_HEADER_MISSING');
  });

  it('stops a token at once', async () => {
    const id = await newWriter('stop');
    const revoked = await issue(id, 'Revoked');
    await http().get('/api/v1/auth/me').set(bearer(revoked.token)).expect(200);
    const res = await owner
      .post(`${tokensPath(id)}/${revoked.id}/revoke`)
      .set(csrf)
      .expect(200);
    expect((res.body as ApiToken).revokedAt).not.toBeNull();
    const after = await http().get('/api/v1/auth/me').set(bearer(revoked.token)).expect(401);
    expect((after.body as Problem).code).toBe('AUTH_REQUIRED');

    // A second revoke changes nothing and writes no second audit row.
    const again = await owner
      .post(`${tokensPath(id)}/${revoked.id}/revoke`)
      .set(csrf)
      .expect(200);
    expect((again.body as ApiToken).revokedAt).toBe((res.body as ApiToken).revokedAt);
    expect(
      await prisma.auditLog.count({ where: { action: 'API_TOKEN_REVOKED', entityId: revoked.id } }),
    ).toBe(1);
    const audit = await prisma.auditLog.findFirstOrThrow({
      where: { action: 'API_TOKEN_REVOKED', entityId: revoked.id },
    });
    expect((audit.before as { revokedAt: unknown }).revokedAt).toBeNull();
    expect((audit.after as { revokedAt: unknown }).revokedAt).toBe(
      (res.body as ApiToken).revokedAt,
    );

    const disabled = await issue(id, 'Disabled');
    await http().get('/api/v1/auth/me').set(bearer(disabled.token)).expect(200);
    await owner.patch(`/api/v1/users/${id}`).set(csrf).send({ isActive: false }).expect(200);
    await http().get('/api/v1/auth/me').set(bearer(disabled.token)).expect(401);

    // Enabling the account again does not bring the old token back.
    await owner.patch(`/api/v1/users/${id}`).set(csrf).send({ isActive: true }).expect(200);
    await http().get('/api/v1/auth/me').set(bearer(disabled.token)).expect(401);
    const demoted = await issue(id, 'Demoted');
    await http().get('/api/v1/auth/me').set(bearer(demoted.token)).expect(200);
    await owner.patch(`/api/v1/users/${id}`).set(csrf).send({ role: 'STAFF' }).expect(200);
    await http().get('/api/v1/auth/me').set(bearer(demoted.token)).expect(401);
    // Nor does making the account a writer again.
    await owner.patch(`/api/v1/users/${id}`).set(csrf).send({ role: 'WRITER' }).expect(200);
    await http().get('/api/v1/auth/me').set(bearer(demoted.token)).expect(401);
    expect(
      await prisma.auditLog.count({
        where: { action: 'API_TOKEN_REVOKED', entityId: disabled.id },
      }),
    ).toBe(1);
    const row = await prisma.apiToken.findUniqueOrThrow({ where: { id: disabled.id } });
    expect(row.revokedAt).not.toBeNull();
  });

  it('revokes the tokens of an account whose password is reset', async () => {
    const id = await newWriter('reset');
    const created = await issue(id);
    await http().get('/api/v1/auth/me').set(bearer(created.token)).expect(200);
    await owner
      .post(`/api/v1/users/${id}/password`)
      .set(csrf)
      .send({ password: 'another-password-12' })
      .expect(204);
    await http().get('/api/v1/auth/me').set(bearer(created.token)).expect(401);
  });

  it('answers 404 for tokens of an unknown account or another account', async () => {
    await owner.get(tokensPath('missing-user')).expect(404);
    const mine = await newWriter('mine');
    const other = await newWriter('other');
    const token = await issue(other);
    await owner
      .post(`${tokensPath(mine)}/${token.id}/revoke`)
      .set(csrf)
      .expect(404);
    await http().get('/api/v1/auth/me').set(bearer(token.token)).expect(200);
  });

  it('matches the bearer scheme in any case, even with a cookie session', async () => {
    const id = await newWriter('case');
    const created = await issue(id);
    await http().get('/api/v1/auth/me').set('Authorization', `bearer ${created.token}`).expect(200);
    await owner.get('/api/v1/auth/me').set('Authorization', 'bearer mrw_wrong').expect(401);
  });

  it('keeps tokens to writers, five at most', async () => {
    const forStaff = await owner
      .post(tokensPath(staffId))
      .set(csrf)
      .send({ name: 'Nope' })
      .expect(409);
    expect((forStaff.body as Problem).code).toBe('API_TOKEN_WRITER_ONLY');
    await owner.post(tokensPath('missing-user')).set(csrf).send({ name: 'Nope' }).expect(404);
    const inactive = (
      await seedUser(prisma, {
        username: 'idle',
        password: WRITER_PASSWORD,
        role: 'WRITER',
        isActive: false,
      })
    ).id;
    const idle = await owner
      .post(tokensPath(inactive))
      .set(csrf)
      .send({ name: 'Nope' })
      .expect(409);
    expect((idle.body as Problem).code).toBe('API_TOKEN_WRITER_ONLY');

    const id = await newWriter('limit');
    const first = await issue(id, 'one');
    for (const name of ['two', 'three', 'four', 'five']) await issue(id, name);
    const sixth = await owner.post(tokensPath(id)).set(csrf).send({ name: 'six' }).expect(409);
    expect((sixth.body as Problem).code).toBe('API_TOKEN_LIMIT');
    // A revoked token frees a place.
    await owner
      .post(`${tokensPath(id)}/${first.id}/revoke`)
      .set(csrf)
      .expect(200);
    await issue(id, 'six');

    const writer = await loginAgent(app, 'viet', WRITER_PASSWORD);
    const own = await writer
      .post(tokensPath(writerId))
      .set(csrf)
      .send({ name: 'Mine' })
      .expect(403);
    expect((own.body as Problem).code).toBe('FORBIDDEN');
    await writer.get(tokensPath(writerId)).expect(403);
    const viaToken = await issue(writerId, 'Self');
    const self = await http()
      .post(tokensPath(writerId))
      .set(bearer(viaToken.token))
      .set(csrf)
      .send({ name: 'Again' })
      .expect(403);
    expect((self.body as Problem).code).toBe('FORBIDDEN');
  });

  it('refuses session routes with a token', async () => {
    const id = await newWriter('session');
    const session = await loginAgent(app, 'session', WRITER_PASSWORD);
    const created = await issue(id);
    const logout = await http()
      .post('/api/v1/auth/logout')
      .set(bearer(created.token))
      .set(csrf)
      .expect(403);
    expect((logout.body as Problem).code).toBe('API_TOKEN_NOT_ALLOWED');
    const password = await http()
      .post(`/api/v1/users/${id}/password`)
      .set(bearer(created.token))
      .set(csrf)
      .send({ password: 'another-password-12' })
      .expect(403);
    expect((password.body as Problem).code).toBe('API_TOKEN_NOT_ALLOWED');

    // The writer's own cookie session is untouched by all of this.
    await session.get('/api/v1/auth/me').expect(200);
  });

  it('never shows the token again', async () => {
    const id = await newWriter('secret');
    const created = await issue(id, 'Hidden');
    const listed = await owner.get(tokensPath(id)).expect(200);
    const body = listed.body as { data: ApiToken[] };
    expect(JSON.stringify(body)).not.toContain(created.token);
    expect(body.data[0]).toMatchObject({ id: created.id, prefix: created.prefix });
    expect(body.data[0]).not.toHaveProperty('token');

    const logs = await owner
      .get('/api/v1/audit-logs')
      .query({ entityType: 'ApiToken' })
      .expect(200);
    expect(JSON.stringify(logs.body)).not.toContain(created.token);
    const stored = await prisma.auditLog.findMany({ where: { entityId: created.id } });
    expect(JSON.stringify(stored)).not.toContain(created.token);
    expect(stored[0]).toMatchObject({ action: 'API_TOKEN_CREATED', entityType: 'ApiToken' });
    expect(stored[0]?.after).toEqual({ userId: id, name: 'Hidden', prefix: created.prefix });
  });

  it('refuses a wrong token and does not fall back to a cookie', async () => {
    const wrong = await http().get('/api/v1/auth/me').set(bearer('mrw_khong-dung')).expect(401);
    expect((wrong.body as Problem).code).toBe('AUTH_REQUIRED');
    // A wrong bearer stays refused even when the same request carries a valid cookie session.
    await owner.get('/api/v1/auth/me').set(bearer('mrw_khong-dung')).expect(401);
  });

  it('touches lastUsedAt at most once a minute', async () => {
    const id = await newWriter('touch');
    const created = await issue(id);
    await http().get('/api/v1/auth/me').set(bearer(created.token)).expect(200);
    const first = await prisma.apiToken.findUniqueOrThrow({ where: { id: created.id } });
    expect(first.lastUsedAt).not.toBeNull();
    await http().get('/api/v1/auth/me').set(bearer(created.token)).expect(200);
    const second = await prisma.apiToken.findUniqueOrThrow({ where: { id: created.id } });
    expect(second.lastUsedAt?.getTime()).toBe(first.lastUsedAt?.getTime());
  });
});
