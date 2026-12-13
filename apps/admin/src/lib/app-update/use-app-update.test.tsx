import { act, renderHook, screen, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppUpdateBanner } from '~/components/layout/app-update-banner/app-update-banner';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { APP_BUILD_ID, APP_UPDATE_CHECK_MS } from './app-update';
import { useAppUpdate } from './use-app-update';

/** Serves `answers` in turn as /version.json (the last one again after that), counting reads. */
function serveVersion(...answers: (() => Response)[]) {
  const reads: number[] = [];
  mswServer.use(
    http.get('*/version.json', () => {
      reads.push(1);
      const answer = answers[Math.min(reads.length, answers.length) - 1];
      return answer ? answer() : HttpResponse.json({ build: APP_BUILD_ID });
    }),
  );
  return reads;
}

const build = (id: string) => () => HttpResponse.json({ build: id });
const showAgain = () => document.dispatchEvent(new Event('visibilitychange'));

afterEach(() => {
  vi.useRealTimers();
});

describe('useAppUpdate', () => {
  it('offers a reload when the served build differs', async () => {
    serveVersion(build('a-newer-build'));
    renderWithProviders(<AppUpdateBanner />);
    showAgain();
    expect(await screen.findByText(translateVi('appUpdate.ready'))).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: translateVi('appUpdate.reload') }),
    ).toBeInTheDocument();
  });

  it('stays quiet when the build is the same', async () => {
    const reads = serveVersion(build(APP_BUILD_ID));
    const { result } = renderHook(() => useAppUpdate());
    showAgain();
    await waitFor(() => expect(reads).toHaveLength(1));
    expect(result.current.updateReady).toBe(false);
  });

  it('stays quiet when version.json cannot be read', async () => {
    const reads = serveVersion(
      () => HttpResponse.json({ code: 'UNKNOWN' }, { status: 500 }),
      () => HttpResponse.json({ version: 7 }),
    );
    const { result } = renderHook(() => useAppUpdate());
    showAgain();
    await waitFor(() => expect(reads).toHaveLength(1));
    showAgain();
    await waitFor(() => expect(reads).toHaveLength(2));
    expect(result.current.updateReady).toBe(false);
  });

  it('checks again every five minutes', async () => {
    // Time still runs, so waitFor (which polls with setInterval too) keeps polling.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'], shouldAdvanceTime: true });
    const reads = serveVersion(build(APP_BUILD_ID), build('a-newer-build'));
    const { result } = renderHook(() => useAppUpdate());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(APP_UPDATE_CHECK_MS);
    });
    await waitFor(() => expect(reads).toHaveLength(1));
    expect(result.current.updateReady).toBe(false);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(APP_UPDATE_CHECK_MS);
    });
    await waitFor(() => expect(result.current.updateReady).toBe(true));
  });
});
