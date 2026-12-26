import type { Photo } from '@motorent/contracts/photos';
import { mountLivingPhoto, type MountedLivingPhoto } from '@motorent/living-photo/mount';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiUrl, photoFixture, problem } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { LivingPhotoPreview } from './living-photo-preview';

vi.mock('@motorent/living-photo/mount', () => ({ mountLivingPhoto: vi.fn() }));

const ALT = 'Honda Lead, ảnh 1';
const PHOTO: Photo = photoFixture({
  id: 'photo-7',
  kind: 'BIKE_MODEL',
  ownerType: 'BIKE_MODEL',
  ownerId: 'model-1',
  width: 1600,
  height: 1200,
  depthUrl: 'http://127.0.0.1:9090/motorent-public/bike-models/model-1/a.depth-1.png',
});
/** jsdom has no object URLs: each blob gets one named after its type. */
const PHOTO_URL = 'blob:test/image/jpeg';
const DEPTH_URL = 'blob:test/image/png';

const tl = (key: string) => translateVi(`fleet.livingPhoto.${key}`);

const OBJECT_URL_METHODS = ['createObjectURL', 'revokeObjectURL'] as const;
const originals = OBJECT_URL_METHODS.map(
  (name) => [name, Object.getOwnPropertyDescriptor(URL, name)] as const,
);
const revoked: string[] = [];

beforeEach(() => {
  revoked.length = 0;
  URL.createObjectURL = (object: Blob | MediaSource) =>
    `blob:test/${'type' in object ? object.type : ''}`;
  URL.revokeObjectURL = (url: string) => {
    revoked.push(url);
  };
  mswServer.use(
    http.get(apiUrl('/photos/:id/file'), ({ request }) => {
      const part = new URL(request.url).searchParams.get('part');
      return new HttpResponse(new Uint8Array([1, 2, 3]), {
        headers: { 'Content-Type': part === 'depth' ? 'image/png' : 'image/jpeg' },
      });
    }),
  );
});

afterEach(() => {
  for (const [name, descriptor] of originals) {
    if (descriptor === undefined) Reflect.deleteProperty(URL, name);
    else Object.defineProperty(URL, name, descriptor);
  }
  vi.mocked(mountLivingPhoto).mockReset();
  delete document.documentElement.dataset.mode;
});

/** The preview as the maker opens it: "Đóng" removes it. */
function Opened() {
  const [open, setOpen] = useState(true);
  return open ? (
    <LivingPhotoPreview photo={PHOTO} alt={ALT} onClose={() => setOpen(false)} />
  ) : null;
}

/** A mounted living photo, and the spy on its destroy. */
function mounted(): { living: MountedLivingPhoto; destroy: () => void } {
  const destroy = vi.fn();
  return { living: { destroy, setHalo: vi.fn() }, destroy };
}

function mountOptions() {
  const options = vi.mocked(mountLivingPhoto).mock.calls[0]?.[0];
  if (options === undefined) throw new Error('mountLivingPhoto was not called');
  return options;
}

async function close() {
  await userEvent.setup().click(screen.getByRole('button', { name: translateVi('common.close') }));
  expect(screen.queryByRole('dialog')).toBeNull();
}

describe('LivingPhotoPreview', () => {
  it('draws the living photo from the photo and depth map read through the api', async () => {
    const { living, destroy } = mounted();
    vi.mocked(mountLivingPhoto).mockResolvedValue(living);
    renderWithProviders(<Opened />);
    const dialog = await screen.findByRole('dialog', { name: tl('previewTitle') });
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    const options = mountOptions();
    expect(options.photoUrl).toBe(PHOTO_URL);
    expect(options.depthUrl).toBe(DEPTH_URL);
    expect(options.halo).toBe('shadow');
    expect(options.win).toBe(window);
    expect(options.canvas).toBe(dialog.querySelector('canvas'));
    expect(options.frame).toContainElement(options.canvas);
    // The still photo holds the frame until the first frame is drawn, then the canvas takes over.
    expect(screen.getByRole('img', { name: ALT })).toHaveAttribute('src', PHOTO_URL);
    await waitFor(() => expect(options.frame).toHaveAttribute('data-living', 'on'));
    expect(screen.getByText(tl('previewHint'))).toBeInTheDocument();

    await close();
    expect(destroy).toHaveBeenCalledTimes(1);
    expect(revoked).toEqual(expect.arrayContaining([PHOTO_URL, DEPTH_URL]));
  });

  it('keeps the still photo where the living photo cannot run', async () => {
    vi.mocked(mountLivingPhoto).mockResolvedValue(null);
    renderWithProviders(<Opened />);
    expect(await screen.findByText(tl('stillOnly'))).toBeInTheDocument();
    expect(screen.getByRole('img', { name: ALT })).toHaveAttribute('src', PHOTO_URL);
    expect(mountOptions().frame).not.toHaveAttribute('data-living');
    await close();
    expect(revoked).toEqual(expect.arrayContaining([PHOTO_URL, DEPTH_URL]));
  });

  it('shows the still photo again when the canvas loses its WebGL context', async () => {
    const { living, destroy } = mounted();
    vi.mocked(mountLivingPhoto).mockResolvedValue(living);
    renderWithProviders(<Opened />);
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    const { frame, canvas } = mountOptions();
    await waitFor(() => expect(frame).toHaveAttribute('data-living', 'on'));
    act(() => {
      canvas.dispatchEvent(new Event('webglcontextlost'));
    });
    expect(frame).not.toHaveAttribute('data-living');
    expect(destroy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('img', { name: ALT })).toHaveAttribute('src', PHOTO_URL);
    expect(screen.getByText(tl('stillOnly'))).toBeInTheDocument();
    await close();
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it('drops a living photo whose context was lost while it mounted', async () => {
    const { living, destroy } = mounted();
    let finish: (value: MountedLivingPhoto) => void = () => undefined;
    vi.mocked(mountLivingPhoto).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    renderWithProviders(<Opened />);
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    const { frame, canvas } = mountOptions();
    act(() => {
      canvas.dispatchEvent(new Event('webglcontextlost'));
    });
    finish(living);
    await waitFor(() => expect(destroy).toHaveBeenCalledTimes(1));
    expect(frame).not.toHaveAttribute('data-living');
    expect(screen.getByText(tl('stillOnly'))).toBeInTheDocument();
  });

  it('ends a living photo that finished mounting after the preview closed', async () => {
    const { living, destroy } = mounted();
    let finish: (value: MountedLivingPhoto) => void = () => undefined;
    vi.mocked(mountLivingPhoto).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    renderWithProviders(<Opened />);
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    await close();
    expect(revoked).toEqual(expect.arrayContaining([PHOTO_URL, DEPTH_URL]));
    finish(living);
    await waitFor(() => expect(destroy).toHaveBeenCalledTimes(1));
  });

  it('draws the red halo in dark mode, as the site does', async () => {
    document.documentElement.dataset.mode = 'dark';
    vi.mocked(mountLivingPhoto).mockResolvedValue(mounted().living);
    renderWithProviders(<Opened />);
    await waitFor(() => expect(mountLivingPhoto).toHaveBeenCalledTimes(1));
    expect(mountOptions().halo).toBe('red');
  });

  it('explains a depth map the api cannot find', async () => {
    mswServer.use(http.get(apiUrl('/photos/:id/file'), () => problem(404, 'NOT_FOUND')));
    renderWithProviders(<Opened />);
    expect(await screen.findByRole('alert')).toHaveTextContent(translateVi('errors.NOT_FOUND'));
    expect(mountLivingPhoto).not.toHaveBeenCalled();
  });
});
