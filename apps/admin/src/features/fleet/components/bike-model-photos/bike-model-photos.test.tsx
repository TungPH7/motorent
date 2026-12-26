import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiUrl, ownerUser, photoFixture, signedInAs } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { BikeModelPhotos } from './bike-model-photos';

const PUBLIC_URL = 'http://127.0.0.1:9090/motorent-public/bike-models/model-1/a.jpg';

describe('BikeModelPhotos', () => {
  it('shows the model photos at their public address and hides one from the site', async () => {
    const hidden: string[] = [];
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/photos'), () =>
        HttpResponse.json({
          data: [
            photoFixture({
              id: 'photo-7',
              kind: 'BIKE_MODEL',
              ownerType: 'BIKE_MODEL',
              ownerId: 'model-1',
              hidden: hidden.includes('photo-7'),
            }),
          ],
        }),
      ),
      http.post(apiUrl('/photos/:id/view'), () =>
        HttpResponse.json({ url: PUBLIC_URL, expiresAt: null }),
      ),
      http.post(apiUrl('/photos/:id/hide'), ({ params }) => {
        hidden.push(String(params.id));
        return HttpResponse.json(
          photoFixture({
            id: 'photo-7',
            kind: 'BIKE_MODEL',
            ownerType: 'BIKE_MODEL',
            hidden: true,
          }),
        );
      }),
    );
    renderWithProviders(<BikeModelPhotos modelId="model-1" modelName="Honda Lead" />);
    const photo = await screen.findByRole('img', {
      name: translateVi('fleet.photos.alt', { name: 'Honda Lead', n: 1 }),
    });
    expect(photo).toHaveAttribute('src', PUBLIC_URL);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: translateVi('fleet.photos.hide') }));
    await waitFor(() => expect(hidden).toEqual(['photo-7']));
    expect(
      await within(
        screen.getByRole('list', { name: translateVi('fleet.photos.title') }),
      ).findByText(translateVi('fleet.photos.hidden')),
    ).toBeInTheDocument();
  });

  it('gives each photo on the site its living photo, with a hint for the best photos', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/photos'), () =>
        HttpResponse.json({
          data: ['photo-7', 'photo-8'].map((id) =>
            photoFixture({
              id,
              kind: 'BIKE_MODEL',
              ownerType: 'BIKE_MODEL',
              ownerId: 'model-1',
              hidden: id === 'photo-8',
            }),
          ),
        }),
      ),
      http.post(apiUrl('/photos/:id/view'), () =>
        HttpResponse.json({ url: PUBLIC_URL, expiresAt: null }),
      ),
    );
    renderWithProviders(<BikeModelPhotos modelId="model-1" modelName="Honda Lead" />);
    const list = await screen.findByRole('list', { name: translateVi('fleet.photos.title') });
    const [shown, hidden] = await within(list).findAllByRole('listitem');
    if (shown === undefined || hidden === undefined) throw new Error('two photos expected');
    // A hidden photo is not on the site, so it needs no living photo.
    expect(within(shown).getByText(translateVi('fleet.livingPhoto.none'))).toBeInTheDocument();
    expect(within(hidden).queryByText(translateVi('fleet.livingPhoto.none'))).toBeNull();
    expect(screen.getByText(translateVi('fleet.livingPhoto.hint'))).toBeInTheDocument();
  });
});
