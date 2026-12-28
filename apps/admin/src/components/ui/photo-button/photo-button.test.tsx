import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { allQueuedPhotos } from '~/lib/photos/photo-queue-store';
import { signedInAs, staffUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { PhotoButton } from './photo-button';

const compressed = vi.hoisted(() => vi.fn());
vi.mock('~/lib/photos/compress-photo', () => ({
  compressPhoto: compressed.mockImplementation((file: Blob) =>
    Promise.resolve(new Blob([file], { type: 'image/jpeg' })),
  ),
}));

/**
 * Chooses a photo, and waits until the button has done with it (it takes the next one): what is
 * still under way when a test ends would run on after the test's window has gone.
 */
async function choose(input: HTMLElement, file: File) {
  fireEvent.change(input, { target: { files: [file] } });
  expect(input).toBeDisabled();
  await waitFor(() => expect(input).toBeEnabled());
}

describe('PhotoButton', () => {
  it('queues the chosen photo for its contract and kind, under the name of who took it', async () => {
    mswServer.use(signedInAs(staffUser));
    renderWithProviders(
      <PhotoButton kind="ODOMETER" ownerType="CONTRACT" ownerId="contract-1" label="Đồng hồ km" />,
    );
    const input = screen.getByLabelText('Đồng hồ km');
    await waitFor(() => expect(input).toBeEnabled());
    expect(input).toHaveAttribute('accept', 'image/*');
    expect(input).toHaveAttribute('capture', 'environment');
    await choose(input, new File([new Uint8Array([0xff, 0xd8, 0xff])], 'km.jpg'));
    expect(await allQueuedPhotos()).toMatchObject([
      {
        kind: 'ODOMETER',
        ownerType: 'CONTRACT',
        ownerId: 'contract-1',
        takenById: staffUser.id,
        attempts: 0,
        failure: null,
      },
    ]);
  });

  it('source="file" renders an input without capture, and shrinks a hero less', async () => {
    mswServer.use(signedInAs(staffUser));
    renderWithProviders(
      <PhotoButton
        kind="HOME_HERO_WIDE"
        ownerType="SHOP"
        ownerId="shop"
        label="Tải ảnh"
        source="file"
      />,
    );
    const input = screen.getByLabelText('Tải ảnh');
    expect(input).toHaveAttribute('accept', 'image/*');
    expect(input).not.toHaveAttribute('capture');
    await waitFor(() => expect(input).toBeEnabled());
    await choose(input, new File(['x'], 'hero.jpg'));
    expect(compressed).toHaveBeenCalledWith(expect.any(File), {
      longEdgePx: 2400,
      keepTransparency: false,
    });
  });

  it('keeps the transparency of an island picture, and only of that', async () => {
    mswServer.use(signedInAs(staffUser));
    renderWithProviders(
      <PhotoButton
        kind="BIKE_ISLAND"
        ownerType="BIKE_MODEL"
        ownerId="model-1"
        label="Tải ảnh đảo"
        source="file"
      />,
    );
    const input = screen.getByLabelText('Tải ảnh đảo');
    await waitFor(() => expect(input).toBeEnabled());
    await choose(input, new File(['x'], 'island.png'));
    expect(compressed).toHaveBeenCalledWith(expect.any(File), {
      longEdgePx: 1600,
      keepTransparency: true,
    });
  });

  it('queues the photo of a page the staff leaves while it is being read', async () => {
    mswServer.use(signedInAs(staffUser));
    let finish = (_photo: Blob) => {};
    compressed.mockReturnValueOnce(new Promise<Blob>((resolve) => (finish = resolve)));
    const { unmount } = renderWithProviders(
      <PhotoButton kind="ODOMETER" ownerType="CONTRACT" ownerId="contract-left" label="Km" />,
    );
    const input = screen.getByLabelText('Km');
    await waitFor(() => expect(input).toBeEnabled());
    fireEvent.change(input, { target: { files: [new File(['x'], 'km.jpg')] } });
    unmount();
    finish(new Blob(['x']));
    await waitFor(async () =>
      expect((await allQueuedPhotos()).map((photo) => photo.ownerId)).toContain('contract-left'),
    );
  });
});
