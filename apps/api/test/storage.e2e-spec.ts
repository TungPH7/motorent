import { HeadObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { StorageService } from '../src/modules/storage/storage.service';
import {
  s3Env,
  startS3Mock,
  TEST_PRIVATE_BUCKET,
  TEST_PUBLIC_BUCKET,
  type S3Mock,
} from './support/s3mock';

describe('Storage (e2e, S3Mock)', () => {
  let s3: S3Mock;
  let storage: StorageService;

  beforeAll(async () => {
    s3 = await startS3Mock();
    Object.assign(process.env, s3Env(s3.endpoint));
    storage = new StorageService({
      region: 'ap-southeast-1',
      endpoint: s3.endpoint,
      browserEndpoint: s3.endpoint,
      forcePathStyle: true,
      privateBucket: TEST_PRIVATE_BUCKET,
      publicBucket: TEST_PUBLIC_BUCKET,
      publicBaseUrl: `${s3.endpoint}/${TEST_PUBLIC_BUCKET}`,
    });
  }, 120_000);

  afterAll(async () => {
    await s3.stop();
  });

  const bytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

  it('keeps a private photo encrypted, readable only through a signed link', async () => {
    await storage.putPrivate('contracts/c1/p1.jpg', bytes, 'image/jpeg');
    expect(await storage.hasPrivate('contracts/c1/p1.jpg')).toBe(true);
    expect(await storage.hasPrivate('contracts/c1/none.jpg')).toBe(false);

    const response = await fetch(await storage.privateViewUrl('contracts/c1/p1.jpg', 300));
    expect(response.status).toBe(200);
    expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes);

    const head = await new S3Client({
      region: 'ap-southeast-1',
      endpoint: s3.endpoint,
      forcePathStyle: true,
    }).send(new HeadObjectCommand({ Bucket: TEST_PRIVATE_BUCKET, Key: 'contracts/c1/p1.jpg' }));
    expect(head.ServerSideEncryption).toBe('AES256');
  });

  it('serves a model photo at its public address', async () => {
    await storage.putPublic('bike-models/m1/p1.jpg', bytes, 'image/jpeg');
    const response = await fetch(storage.publicUrl('bike-models/m1/p1.jpg'));
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/jpeg');
  });
});
