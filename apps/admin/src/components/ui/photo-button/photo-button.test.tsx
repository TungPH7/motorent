import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { allQueuedPhotos } from '~/lib/photos/photo-queue-store';
import { signedInAs, staffUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { PhotoButton } from './photo-button';

vi.mock('~/lib/photos/compress-photo', () => ({
  compressPhoto: (file: Blob) => Promise.resolve(new Blob([file], { type: 'image/jpeg' })),
}));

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
    fireEvent.change(input, {
      target: { files: [new File([new Uint8Array([0xff, 0xd8, 0xff])], 'km.jpg')] },
    });
    await waitFor(async () => {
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
  });
});
