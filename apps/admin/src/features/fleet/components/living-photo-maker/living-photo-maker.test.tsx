import type { Photo } from '@motorent/contracts/photos';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '~/lib/http/api-error';
import { createBrowserDeps } from '~/lib/living-photo/browser-deps';
import { LivingPhotoError } from '~/lib/living-photo/living-photo-error';
import {
  makeDepthMap,
  type MakeDepthMapDeps,
  type MakeStep,
} from '~/lib/living-photo/make-depth-map';
import type { ModelProgress } from '~/lib/living-photo/model-cache';
import { FIRST_DOWNLOAD_MB } from '~/lib/living-photo/model-files';
import { usePhotos } from '~/lib/photos/photos-query';
import { apiUrl, photoFixture } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { LivingPhotoMaker } from './living-photo-maker';

vi.mock('~/lib/living-photo/browser-deps', () => ({ createBrowserDeps: vi.fn() }));
vi.mock('~/lib/living-photo/make-depth-map', () => ({ makeDepthMap: vi.fn() }));
// The preview has its own tests; here it only has to open and close.
vi.mock('../living-photo-preview/living-photo-preview', () => ({
  LivingPhotoPreview: ({ photo, onClose }: { photo: Photo; onClose: () => void }) => (
    <div role="dialog" aria-label={`preview ${photo.id}`}>
      <button type="button" onClick={onClose}>
        close preview
      </button>
    </div>
  ),
}));

const MODEL_ID = 'model-1';
const DEPTH_URL = 'http://127.0.0.1:9090/motorent-public/bike-models/model-1/a.depth-1.png';
/** The maker runs on a laptop or desktop screen only (spec §5.7.2: 64rem and wider). */
const DESKTOP_QUERY = '(min-width: 64rem)';

const tl = (key: string, values?: Record<string, number>) =>
  translateVi(`fleet.livingPhoto.${key}`, values);

const modelPhoto = (overrides: Partial<Photo> = {}): Photo =>
  photoFixture({
    id: 'photo-7',
    kind: 'BIKE_MODEL',
    ownerType: 'BIKE_MODEL',
    ownerId: MODEL_ID,
    width: 1600,
    height: 1200,
    ...overrides,
  });

const fakeDeps: MakeDepthMapDeps = {
  readPhoto: vi.fn(),
  decode: vi.fn(),
  estimators: { mask: { run: vi.fn() }, depth: { run: vi.fn() } },
  encodePng: vi.fn(),
  upload: vi.fn(),
};

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: Error) => void = () => undefined;
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

/** A download that only ends when it is cancelled, as the real one does. */
function downloadUntilCancelled(_backend: unknown, _progress: ModelProgress, signal: AbortSignal) {
  return new Promise<MakeDepthMapDeps>((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')));
  });
}

let wideScreen = true;
/** What GET /photos answers: the depth map of each photo, by id. */
let depthUrls: Record<string, string | null> = {};

beforeEach(() => {
  wideScreen = true;
  depthUrls = { 'photo-7': null };
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: wideScreen && query === DESKTOP_QUERY,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }) as unknown as MediaQueryList,
  );
  mswServer.use(
    http.get(apiUrl('/photos'), () =>
      HttpResponse.json({
        data: Object.entries(depthUrls).map(([id, depthUrl]) => modelPhoto({ id, depthUrl })),
      }),
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.mocked(createBrowserDeps).mockReset();
  vi.mocked(makeDepthMap).mockReset();
});

/** The model's photos as the page lists them, each with its maker. */
function Photos() {
  const photos = usePhotos('BIKE_MODEL', MODEL_ID);
  return (
    <>
      {photos.data?.data.map((photo) => (
        <section key={photo.id} aria-label={photo.id}>
          <LivingPhotoMaker photo={photo} alt={`Honda Lead, ${photo.id}`} />
        </section>
      ))}
    </>
  );
}

const card = (id: string) => screen.findByRole('region', { name: id });

async function startMaking(id = 'photo-7') {
  const user = userEvent.setup();
  await user.click(within(await card(id)).getByRole('button', { name: tl('make') }));
  await waitFor(() => expect(createBrowserDeps).toHaveBeenCalled());
  return user;
}

function lastSignal(): AbortSignal {
  const signal = vi.mocked(createBrowserDeps).mock.calls.at(-1)?.[2];
  if (signal === undefined) throw new Error('createBrowserDeps was not called');
  return signal;
}

describe('LivingPhotoMaker', () => {
  it('says a photo has no living photo yet and offers to make one', async () => {
    renderWithProviders(<Photos />);
    const photo = await card('photo-7');
    expect(within(photo).getByText(tl('none'))).toBeInTheDocument();
    expect(within(photo).getByRole('button', { name: tl('make') })).toBeEnabled();
    expect(within(photo).queryByRole('button', { name: tl('preview') })).toBeNull();
  });

  it('offers to redo and preview a living photo that exists', async () => {
    depthUrls = { 'photo-7': DEPTH_URL };
    renderWithProviders(<Photos />);
    const photo = await card('photo-7');
    expect(within(photo).getByText(tl('ready'))).toBeInTheDocument();
    expect(within(photo).getByRole('button', { name: tl('remake') })).toBeEnabled();
    const user = userEvent.setup();
    await user.click(within(photo).getByRole('button', { name: tl('preview') }));
    expect(screen.getByRole('dialog', { name: 'preview photo-7' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'close preview' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the download percent, then each step, then the photo as saved', async () => {
    const deps = deferred<MakeDepthMapDeps>();
    let progress: ModelProgress = () => undefined;
    vi.mocked(createBrowserDeps).mockImplementation((_backend, onProgress) => {
      progress = onProgress;
      return deps.promise;
    });
    const made = deferred<Photo>();
    let report: (step: MakeStep) => void = () => undefined;
    vi.mocked(makeDepthMap).mockImplementation((_id, _deps, onStep) => {
      report = onStep;
      return made.promise;
    });
    renderWithProviders(<Photos />);
    await startMaking();
    const photo = await card('photo-7');
    // Until both model files told their size, there is no percent to show.
    expect(within(photo).getByText(tl('downloadingUnknown'))).toBeInTheDocument();
    // How much the first run downloads comes from the model files, not from the message.
    const hint = within(photo).getByText(tl('downloadHint', FIRST_DOWNLOAD_MB));
    expect(hint).toHaveTextContent(String(FIRST_DOWNLOAD_MB.min));
    expect(hint).toHaveTextContent(String(FIRST_DOWNLOAD_MB.max));
    act(() => progress(50, 200));
    expect(within(photo).getByText(tl('downloading', { percent: 25 }))).toBeInTheDocument();

    deps.resolve(fakeDeps);
    await act(async () => {
      await deps.promise;
    });
    await waitFor(() => expect(makeDepthMap).toHaveBeenCalled());
    for (const step of ['reading', 'mask', 'depth', 'saving'] as const) {
      act(() => report(step));
      expect(within(photo).getByText(tl(`steps.${step}`))).toBeInTheDocument();
    }

    depthUrls = { 'photo-7': DEPTH_URL };
    made.resolve(modelPhoto({ depthUrl: DEPTH_URL }));
    await act(async () => {
      await made.promise;
    });
    expect(await within(photo).findByText(tl('ready'))).toBeInTheDocument();
    expect(within(photo).getByRole('button', { name: tl('remake') })).toBeEnabled();
    expect(await screen.findByText(tl('saved'))).toBeInTheDocument();

    // WebGPU where the browser has it (jsdom has not); one signal stops both the download and the run.
    expect(createBrowserDeps).toHaveBeenCalledWith('wasm', expect.any(Function), lastSignal());
    expect(makeDepthMap).toHaveBeenCalledWith(
      'photo-7',
      fakeDeps,
      expect.any(Function),
      lastSignal(),
    );
  });

  it('shows the map as saved at once, while the photo list reloads', async () => {
    depthUrls = { 'photo-7': null, 'photo-8': null };
    const reload = deferred<undefined>();
    let saved = false;
    mswServer.use(
      http.get(apiUrl('/photos'), async () => {
        if (saved) await reload.promise;
        return HttpResponse.json({
          data: Object.entries(depthUrls).map(([id, depthUrl]) => modelPhoto({ id, depthUrl })),
        });
      }),
    );
    vi.mocked(createBrowserDeps).mockResolvedValue(fakeDeps);
    const made = deferred<Photo>();
    vi.mocked(makeDepthMap).mockReturnValue(made.promise);
    renderWithProviders(<Photos />);
    await startMaking('photo-7');
    await waitFor(() => expect(makeDepthMap).toHaveBeenCalled());

    saved = true;
    depthUrls = { 'photo-7': DEPTH_URL, 'photo-8': null };
    made.resolve(modelPhoto({ depthUrl: DEPTH_URL }));
    await act(async () => {
      await made.promise;
    });
    // The saved photo shows its map before the list answers again: no dead button in between.
    const photo = await card('photo-7');
    expect(within(photo).getByText(tl('ready'))).toBeInTheDocument();
    expect(within(photo).getByRole('button', { name: tl('remake') })).toBeEnabled();
    expect(within(await card('photo-8')).getByRole('button', { name: tl('make') })).toBeEnabled();
    reload.resolve(undefined);
  });

  it('shows a model file fetched during a step, then that step again', async () => {
    let progress: ModelProgress = () => undefined;
    vi.mocked(createBrowserDeps).mockImplementation((_backend, onProgress) => {
      progress = onProgress;
      return Promise.resolve(fakeDeps);
    });
    let report: (step: MakeStep) => void = () => undefined;
    vi.mocked(makeDepthMap).mockImplementation((_id, _deps, onStep) => {
      report = onStep;
      return new Promise<Photo>(() => undefined);
    });
    renderWithProviders(<Photos />);
    await startMaking();
    await waitFor(() => expect(makeDepthMap).toHaveBeenCalled());
    const photo = await card('photo-7');
    act(() => report('mask'));
    // WebGPU could not run the mask model: its WebAssembly file downloads, then the step goes on.
    act(() => progress(48, 192));
    expect(within(photo).getByText(tl('downloading', { percent: 25 }))).toBeInTheDocument();
    act(() => progress(192, 192));
    expect(within(photo).getByText(tl('steps.mask'))).toBeInTheDocument();
  });

  it('stops the download on "Hủy" and is ready to start again', async () => {
    vi.mocked(createBrowserDeps).mockImplementation(downloadUntilCancelled);
    renderWithProviders(<Photos />);
    const user = await startMaking();
    const photo = await card('photo-7');
    await user.click(within(photo).getByRole('button', { name: tl('cancel') }));
    expect(lastSignal().aborted).toBe(true);
    expect(within(photo).getByRole('button', { name: tl('make') })).toBeEnabled();
    expect(within(photo).queryByRole('button', { name: tl('cancel') })).toBeNull();
    expect(within(photo).queryByRole('alert')).toBeNull();
    expect(makeDepthMap).not.toHaveBeenCalled();
  });

  it('stops the run when the page is left', async () => {
    vi.mocked(createBrowserDeps).mockImplementation(downloadUntilCancelled);
    const { unmount } = renderWithProviders(<Photos />);
    await startMaking();
    unmount();
    expect(lastSignal().aborted).toBe(true);
  });

  it('shows the photo as saved when "Hủy" came too late to stop the upload', async () => {
    vi.mocked(createBrowserDeps).mockResolvedValue(fakeDeps);
    const made = deferred<Photo>();
    vi.mocked(makeDepthMap).mockImplementation((_id, _deps, onStep) => {
      onStep('saving');
      return made.promise;
    });
    renderWithProviders(<Photos />);
    const user = await startMaking();
    const photo = await card('photo-7');
    await user.click(await within(photo).findByRole('button', { name: tl('cancel') }));
    depthUrls = { 'photo-7': DEPTH_URL };
    made.resolve(modelPhoto({ depthUrl: DEPTH_URL }));
    await act(async () => {
      await made.promise;
    });
    expect(await within(photo).findByText(tl('ready'))).toBeInTheDocument();
  });

  it.each([
    ['a browser failure', new LivingPhotoError('SUBJECT_NOT_FOUND'), 'errors.SUBJECT_NOT_FOUND'],
    ['an api refusal', new ApiError(422, 'DEPTH_MAP_MISMATCH'), 'errors.DEPTH_MAP_MISMATCH'],
    [
      'a failed download',
      new LivingPhotoError('MODEL_DOWNLOAD_FAILED'),
      'errors.MODEL_DOWNLOAD_FAILED',
    ],
    ['anything else', new Error('boom'), 'errors.UNKNOWN'],
  ])('explains %s by its code and lets the owner try again', async (_case, error, key) => {
    vi.mocked(createBrowserDeps).mockResolvedValue(fakeDeps);
    vi.mocked(makeDepthMap).mockRejectedValue(error);
    renderWithProviders(<Photos />);
    await startMaking();
    const photo = await card('photo-7');
    expect(await within(photo).findByRole('alert')).toHaveTextContent(translateVi(key));
    expect(within(photo).getByRole('button', { name: tl('make') })).toBeEnabled();
  });

  it('makes one living photo at a time', async () => {
    depthUrls = { 'photo-7': null, 'photo-8': null };
    vi.mocked(createBrowserDeps).mockImplementation(downloadUntilCancelled);
    renderWithProviders(<Photos />);
    const user = await startMaking('photo-7');
    const other = await card('photo-8');
    expect(within(other).getByRole('button', { name: tl('make') })).toBeDisabled();
    await user.click(within(await card('photo-7')).getByRole('button', { name: tl('cancel') }));
    expect(within(other).getByRole('button', { name: tl('make') })).toBeEnabled();
  });

  it('asks for a computer on a screen narrower than 64rem, and still previews there', async () => {
    wideScreen = false;
    depthUrls = { 'photo-7': DEPTH_URL };
    renderWithProviders(<Photos />);
    const photo = await card('photo-7');
    expect(within(photo).getByText(tl('desktopOnly'))).toBeInTheDocument();
    expect(within(photo).queryByRole('button', { name: tl('remake') })).toBeNull();
    expect(within(photo).getByRole('button', { name: tl('preview') })).toBeEnabled();
  });
});
