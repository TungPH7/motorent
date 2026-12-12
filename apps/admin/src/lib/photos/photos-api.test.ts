import { HttpResponse, delay, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiUrl } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { photosApi } from './photos-api';

const TIMEOUT_MS = 20;

describe('photosApi.upload', () => {
  it('gives up on an upload that hangs, as on a dropped network, so the queue tries again', async () => {
    mswServer.use(
      http.post(apiUrl('/photos'), async () => {
        await delay('infinite');
        return HttpResponse.json({});
      }),
    );
    const photo = {
      clientId: 'hung',
      kind: 'ODOMETER' as const,
      ownerId: 'contract-1',
      bytes: new Uint8Array([0xff, 0xd8, 0xff]).buffer,
      takenAt: null,
      attempts: 0,
      nextAttemptAt: new Date().toISOString(),
      failure: null,
      queuedAt: new Date().toISOString(),
    };
    await expect(photosApi.upload(photo, TIMEOUT_MS)).rejects.toMatchObject({ status: 0 });
  });
});
