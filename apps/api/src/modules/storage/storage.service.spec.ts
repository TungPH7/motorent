import { NoSuchKey, S3Client } from '@aws-sdk/client-s3';
import { StorageService } from './storage.service';
import type { S3Config } from './s3.config';

const CONFIG: S3Config = {
  region: 'ap-southeast-1',
  endpoint: 'http://s3mock:9090',
  browserEndpoint: 'http://127.0.0.1:9090',
  forcePathStyle: true,
  privateBucket: 'motorent-private',
  publicBucket: 'motorent-public',
  publicBaseUrl: 'http://127.0.0.1:9090/motorent-public',
};

/** `send` as the tests stub it: its own overloads include a callback form jest would pick. */
const SENDER = S3Client.prototype as { send: (command: unknown) => Promise<unknown> };

describe('StorageService', () => {
  beforeAll(() => {
    process.env.AWS_ACCESS_KEY_ID ??= 'test';
    process.env.AWS_SECRET_ACCESS_KEY ??= 'test';
  });

  it('builds the public address of a model photo, with or without a trailing slash', () => {
    const key = 'bike-models/m1/p1.jpg';
    expect(new StorageService(CONFIG).publicUrl(key)).toBe(
      'http://127.0.0.1:9090/motorent-public/bike-models/m1/p1.jpg',
    );
    expect(
      new StorageService({ ...CONFIG, publicBaseUrl: `${CONFIG.publicBaseUrl}/` }).publicUrl(key),
    ).toBe('http://127.0.0.1:9090/motorent-public/bike-models/m1/p1.jpg');
  });

  it('signs a private photo for the browser, for the time asked', async () => {
    const url = await new StorageService(CONFIG).privateViewUrl('contracts/c1/p1.jpg', 300);
    expect(url.startsWith('http://127.0.0.1:9090/motorent-private/contracts/c1/p1.jpg?')).toBe(
      true,
    );
    expect(new URL(url).searchParams.get('X-Amz-Expires')).toBe('300');
  });

  it('signs with the api endpoint when no browser endpoint is set (production)', async () => {
    const url = await new StorageService({ ...CONFIG, browserEndpoint: '' }).privateViewUrl(
      'contracts/c1/p1.jpg',
      300,
    );
    expect(url.startsWith('http://s3mock:9090/motorent-private/')).toBe(true);
  });

  it('reads a public object back with its content type', async () => {
    const send = jest.spyOn(SENDER, 'send').mockResolvedValue({
      ContentType: 'image/png',
      Body: { transformToByteArray: () => Promise.resolve(new Uint8Array([1, 2, 3])) },
    });
    await expect(new StorageService(CONFIG).getPublic('a.png')).resolves.toEqual({
      body: Buffer.from([1, 2, 3]),
      contentType: 'image/png',
    });
    send.mockRestore();
  });

  it('answers null for a public object that is not there', async () => {
    const send = jest
      .spyOn(SENDER, 'send')
      .mockRejectedValue(new NoSuchKey({ message: 'no key', $metadata: {} }));
    await expect(new StorageService(CONFIG).getPublic('gone.png')).resolves.toBeNull();
    send.mockRestore();
  });
});
