import { HttpResponse, delay, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiUrl } from '~/testing/msw/handlers';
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
