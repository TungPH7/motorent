import type { NestExpressApplication } from '@nestjs/platform-express';
import type { ArticleTargets } from '@motorent/contracts/articles';
import type { Photo } from '@motorent/contracts/photos';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../src/database/prisma.service';
import { createTestApp, csrf, loginAgent } from './support/http';
import { jpegBytes } from './support/jpeg';
import { s3Env, startS3Mock, type S3Mock } from './support/s3mock';
import { seedUser } from './support/seed-user';

type Agent = Awaited<ReturnType<typeof loginAgent>>;
type Problem = { code: string };

/** Three suites start an S3 container at once; the last to start can pass the 30 s default. */
const SETUP_TIMEOUT_MS = 120_000;

describe('Writer role (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let s3: S3Mock;
  let owner: Agent;
  let staff: Agent;
  let writer: Agent;
  let articleId: string;
  let ownerUserId: string;
  let modelId: string;

  const upload = (agent: Agent, ownerType: string, kind: string, ownerId: string) =>
    agent
      .post('/api/v1/photos')
      .set(csrf)
      .field('clientId', randomUUID())
      .field('ownerType', ownerType)
      .field('kind', kind)
      .field('ownerId', ownerId)
      .field('takenAt', '')
      .attach('file', jpegBytes(), { filename: 'photo.jpg', contentType: 'image/jpeg' });

  beforeAll(async () => {
    s3 = await startS3Mock();
    Object.assign(process.env, s3Env(s3.endpoint));
    app = await createTestApp();
    prisma = app.get(PrismaService);
    const ownerId = (
      await seedUser(prisma, { username: 'chu', password: 'owner-password-1', role: 'OWNER' })
    ).id;
    ownerUserId = ownerId;
    await seedUser(prisma, { username: 'hoa', password: 'staff-password-1', role: 'STAFF' });
    await seedUser(prisma, { username: 'viet', password: 'writer-password-1', role: 'WRITER' });
    owner = await loginAgent(app, 'chu', 'owner-password-1');
    staff = await loginAgent(app, 'hoa', 'staff-password-1');
    writer = await loginAgent(app, 'viet', 'writer-password-1');
    articleId = (await prisma.article.create({ data: { kind: 'GUIDE', createdById: ownerId } })).id;
    modelId = (
      await prisma.bikeModel.create({
        data: {
          name: 'Honda Vision',
          slug: 'honda-vision',
          type: 'SCOOTER',
          licenseClass: 'A1',
          dayVnd: 150_000,
          weekVnd: 900_000,
          monthVnd: 2_500_000,
          hourVnd: 30_000,
          depositVnd: 2_000_000,
        },
      })
    ).id;
  }, SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await app.close();
    await s3.stop();
  });

  it('a writer reaches the content and nothing else', async () => {
    for (const path of [
      '/api/v1/contracts',
      '/api/v1/customers',
      '/api/v1/settings',
      '/api/v1/revenue',
      '/api/v1/users',
      '/api/v1/audit-logs',
    ]) {
      const res = await writer.get(path).expect(403);
      expect((res.body as Problem).code).toBe('FORBIDDEN');
    }
    await writer
      .get('/api/v1/photos')
      .query({ ownerType: 'CONTRACT', ownerId: 'whatever' })
      .expect(403);
    await upload(writer, 'BIKE_MODEL', 'BIKE_MODEL', modelId).expect(403);
    const photo = (await upload(writer, 'ARTICLE', 'ARTICLE_IMAGE', articleId).expect(201))
      .body as Photo;
    expect(photo).toMatchObject({ ownerType: 'ARTICLE', ownerId: articleId });
    const listed = await writer
      .get('/api/v1/photos')
      .query({ ownerType: 'ARTICLE', ownerId: articleId })
      .expect(200);
    expect((listed.body as { data: Photo[] }).data.map((item) => item.id)).toEqual([photo.id]);
    await writer.post(`/api/v1/photos/${photo.id}/view`).set(csrf).expect(200);
  });

  it('refuses a writer a contract photo view and hiding an article photo', async () => {
    const photo = (await upload(owner, 'ARTICLE', 'ARTICLE_IMAGE', articleId).expect(201))
      .body as Photo;
    await writer.post(`/api/v1/photos/${photo.id}/hide`).set(csrf).expect(403);
    const row = await prisma.photo.findUniqueOrThrow({ where: { id: photo.id } });
    expect(row.hidden).toBe(false);
    // A private contract photo stays out of a writer's reach, even by its id.
    const contractPhoto = await prisma.photo.create({
      data: {
        clientId: randomUUID(),
        kind: 'CONTRACT_PAGE',
        ownerType: 'CONTRACT',
        ownerId: 'a-contract',
        storageKey: `contracts/a-contract/${randomUUID()}.jpg`,
        uploadedById: ownerUserId,
      },
    });
    await writer.post(`/api/v1/photos/${contractPhoto.id}/view`).set(csrf).expect(403);
  });

  it('lets a writer start a page and read the targets, and keeps staff out', async () => {
    const created = await writer
      .post('/api/v1/articles')
      .set(csrf)
      .send({
        target: { kind: 'PAGE', page: 'TERMS' },
        locale: 'vi',
        draft: {
          title: 'Terms',
          slug: '',
          description: '',
          body: { type: 'doc', content: [{ type: 'paragraph' }] },
        },
      })
      .expect(201);
    const targets = (await writer.get('/api/v1/articles/targets').expect(200))
      .body as ArticleTargets;
    expect(targets.pages.find((entry) => entry.page === 'TERMS')?.articleId).toBe(
      (created.body as { id: string }).id,
    );
    await staff.get('/api/v1/articles/targets').expect(403);
  });

  it('gives staff no rights on article photos', async () => {
    await upload(staff, 'ARTICLE', 'ARTICLE_IMAGE', articleId).expect(403);
    await staff
      .get('/api/v1/photos')
      .query({ ownerType: 'ARTICLE', ownerId: articleId })
      .expect(403);
    const photo = (await upload(owner, 'ARTICLE', 'ARTICLE_IMAGE', articleId).expect(201))
      .body as Photo;
    await staff.post(`/api/v1/photos/${photo.id}/view`).set(csrf).expect(403);
  });
});
