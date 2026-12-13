import { waitFor } from '@testing-library/react';
import { HttpResponse, delay, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { ApiError } from '~/lib/http/api-error';
import { apiUrl, photoFixture, signedInAs, staffUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import {
  enqueuePhoto,
  flushPhotoQueue,
  isFlushingPhotoQueue,
  sendQueuedPhotosNow,
  type NewQueuedPhoto,
} from './photo-queue';
import { allQueuedPhotos } from './photo-queue-store';
import { usePhotos } from './photos-query';
import { usePhotoQueueRunner } from './use-photo-queue-runner';

/** The person signed in, who took the test photos. */
const ME = 'u-staff';
const OWNER = 'contract-1';
/** Well before the queue's first wait (5 s): a send by then was not the scheduled retry. */
const BEFORE_RETRY = { timeout: 2_000 };
const photo = (clientId: string): NewQueuedPhoto => ({
  clientId,
  ownerType: 'CONTRACT',
  kind: 'ODOMETER',
  ownerId: OWNER,
  bytes: new Uint8Array([0xff, 0xd8, 0xff]).buffer,
  takenAt: null,
  takenById: ME,
});

function Runner() {
  usePhotoQueueRunner(ME);
  return null;
}

/** A contract page open beside the runner: its photo list refetches after each photo. */
function RunnerWithList() {
  usePhotoQueueRunner(ME);
  usePhotos('CONTRACT', OWNER);
  return null;
}

/** Answers uploads with `answers` in turn (then 201), counting them. */
function servePhotos(answers: (() => Response)[] = []) {
  const posted: number[] = [];
  mswServer.use(
    signedInAs(staffUser),
    http.post(apiUrl('/photos'), () => {
      posted.push(posted.length + 1);
      const answer = answers[posted.length - 1];
      return answer ? answer() : HttpResponse.json(photoFixture(), { status: 201 });
    }),
  );
  return posted;
}

/** One photo that failed once on the network and now waits for its next try. */
async function photoWaiting(clientId: string) {
  const now = new Date();
  await enqueuePhoto(photo(clientId), now);
  await flushPhotoQueue(() => Promise.reject(new ApiError(0, 'NETWORK')), now, { takenById: ME });
}

const unavailable = () => HttpResponse.json({ code: 'UNKNOWN' }, { status: 503 });

describe('usePhotoQueueRunner', () => {
  it('sends at start every photo an earlier visit left, whatever its wait', async () => {
    await photoWaiting('left');
    const posted = servePhotos();
    renderWithProviders(<Runner />);
    await waitFor(() => expect(posted).toHaveLength(1), BEFORE_RETRY);
    await waitFor(async () => expect(await allQueuedPhotos()).toEqual([]));
  });

  it('sends the waiting photos at once when staff ask', async () => {
    const posted = servePhotos([unavailable]);
    renderWithProviders(<Runner />);
    await enqueuePhoto(photo('asked'));
    await waitFor(() => expect(posted).toHaveLength(1));
    await waitFor(() => expect(isFlushingPhotoQueue()).toBe(false));
    sendQueuedPhotosNow();
    await waitFor(() => expect(posted).toHaveLength(2), BEFORE_RETRY);
  });

  it('sends the waiting photos again when the page comes back into view', async () => {
    const posted = servePhotos([unavailable]);
    renderWithProviders(<Runner />);
    await enqueuePhoto(photo('back'));
    await waitFor(() => expect(posted).toHaveLength(1));
    await waitFor(() => expect(isFlushingPhotoQueue()).toBe(false));
    document.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() => expect(posted).toHaveLength(2), BEFORE_RETRY);
  });

  it('sends the next photo without waiting for the screens to reload', async () => {
    const posted = servePhotos();
    mswServer.use(
      http.get(apiUrl('/photos'), async () => {
        await delay('infinite');
        return HttpResponse.json({ data: [] });
      }),
    );
    renderWithProviders(<RunnerWithList />);
    await enqueuePhoto(photo('first'));
    await enqueuePhoto(photo('second'));
    await waitFor(() => expect(posted).toHaveLength(2));
  });
});
