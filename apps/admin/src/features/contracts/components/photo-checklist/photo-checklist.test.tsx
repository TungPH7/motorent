import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { allQueuedPhotos } from '~/lib/photos/photo-queue-store';
import { apiUrl, signedInAs, staffUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { PhotoChecklist } from './photo-checklist';

vi.mock('~/lib/photos/compress-photo', () => ({
  compressPhoto: (file: Blob) => Promise.resolve(new Blob([file], { type: 'image/jpeg' })),
}));

describe('PhotoChecklist', () => {
  it('lists the return photos: four sides and the odometer required, damage optional', async () => {
    mswServer.use(
      signedInAs(staffUser),
      http.get(apiUrl('/photos'), () => HttpResponse.json({ data: [] })),
    );
    renderWithProviders(
      <PhotoChecklist
        ownerType="RETURN"
        ownerId="contract-1"
        missingKinds={[
          'VEHICLE_FRONT',
          'VEHICLE_REAR',
          'VEHICLE_LEFT',
          'VEHICLE_RIGHT',
          'ODOMETER',
        ]}
      />,
    );
    const rows = within(await screen.findByRole('list')).getAllByRole('listitem');
    expect(rows).toHaveLength(6);
    expect(screen.getAllByText(translateVi('contracts.page.photoMissing'))).toHaveLength(5);
    const damage = screen.getByLabelText(translateVi('photos.kinds.DAMAGE'));
    await waitFor(() => expect(damage).toBeEnabled());
    fireEvent.change(damage, {
      target: { files: [new File([new Uint8Array([0xff, 0xd8, 0xff])], 'scratch.jpg')] },
    });
    await waitFor(async () => {
      expect(await allQueuedPhotos()).toMatchObject([
        { kind: 'DAMAGE', ownerType: 'RETURN', ownerId: 'contract-1' },
      ]);
    });
  });
});
