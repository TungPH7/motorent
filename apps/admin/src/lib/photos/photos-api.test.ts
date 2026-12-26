import { HttpResponse, delay, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiUrl, photoFixture, problem } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { photosApi } from './photos-api';

const TIMEOUT_MS = 20;

const queued = (clientId: string) => ({
  clientId,
  ownerType: 'RETURN' as const,
  kind: 'ODOMETER' as const,
  ownerId: 'contract-1',
  bytes: new Uint8Array([0xff, 0xd8, 0xff]).buffer,
  takenAt: null,
  attempts: 0,
  nextAttemptAt: new Date().toISOString(),
  failure: null,
  queuedAt: new Date().toISOString(),
});

describe('photosApi.upload', () => {
  it('sends the occasion the photo is filed under, as the api checks the kind against it', async () => {
    let body = '';
    mswServer.use(
      http.post(apiUrl('/photos'), async ({ request }) => {
        body = await request.text();
        return HttpResponse.json({ code: 'VALIDATION_FAILED' }, { status: 400 });
      }),
    );
    await expect(photosApi.upload(queued('sent'))).rejects.toMatchObject({ status: 400 });
    expect(body).toMatch(/name="ownerType"\r\n\r\nRETURN\r\n/);
  });

  it('gives up on an upload that hangs, as on a dropped network, so the queue tries again', async () => {
    mswServer.use(
      http.post(apiUrl('/photos'), async () => {
        await delay('infinite');
        return HttpResponse.json({});
      }),
    );
    await expect(photosApi.upload(queued('hung'), TIMEOUT_MS)).rejects.toMatchObject({ status: 0 });
  });
});

describe('photosApi.uploadDepth', () => {
  it('puts the PNG in the file field and returns the photo with its depth map', async () => {
    let seen = { csrf: null as string | null, type: null as string | null, body: '' };
    const saved = photoFixture({
      id: 'model-photo',
      ownerType: 'BIKE_MODEL',
      kind: 'BIKE_MODEL',
      depthUrl: 'https://photos.example.test/photos/a.depth-1.png',
    });
    mswServer.use(
      http.put(apiUrl('/photos/model-photo/depth'), async ({ request }) => {
        seen = {
          csrf: request.headers.get('x-csrf-guard'),
          type: request.headers.get('content-type'),
          body: await request.text(),
        };
        return HttpResponse.json(saved);
      }),
    );

    const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' });
    await expect(photosApi.uploadDepth('model-photo', png)).resolves.toEqual(saved);
    expect(seen.csrf).toBe('1');
    expect(seen.type).toMatch(/^multipart\/form-data/);
    // jsdom's Blob reaches Node's fetch without its bytes or name: the part and its type still show.
    expect(seen.body).toMatch(/name="file"; filename="[^"]*"\r\nContent-Type: image\/png/);
  });

  it('passes on the api code when the map does not fit the photo', async () => {
    mswServer.use(
      http.put(apiUrl('/photos/model-photo/depth'), () => problem(422, 'DEPTH_MAP_MISMATCH')),
    );
    const png = new Blob([new Uint8Array([0x89])], { type: 'image/png' });
    await expect(photosApi.uploadDepth('model-photo', png)).rejects.toMatchObject({
      status: 422,
      code: 'DEPTH_MAP_MISMATCH',
    });
  });
});

describe('photosApi.readFile', () => {
  it('reads the bytes of the photo or its depth map back through the api', async () => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
    let part: string | null = null;
    mswServer.use(
      http.get(apiUrl('/photos/model-photo/file'), ({ request }) => {
        part = new URL(request.url).searchParams.get('part');
        return new HttpResponse(bytes, { headers: { 'Content-Type': 'image/png' } });
      }),
    );

    const file = await photosApi.readFile('model-photo', 'depth');

    expect(part).toBe('depth');
    expect(file.type).toBe('image/png');
    expect(Array.from(new Uint8Array(await file.arrayBuffer()))).toEqual(Array.from(bytes));
  });

  it('turns a refusal into an ApiError with the api code', async () => {
    mswServer.use(
      http.get(apiUrl('/photos/evidence-photo/file'), () => problem(422, 'DEPTH_MAP_MODEL_ONLY')),
    );
    await expect(photosApi.readFile('evidence-photo', 'photo')).rejects.toMatchObject({
      status: 422,
      code: 'DEPTH_MAP_MODEL_ONLY',
    });
  });
});
