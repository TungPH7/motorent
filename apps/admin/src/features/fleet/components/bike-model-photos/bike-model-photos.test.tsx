import type { BikeColor } from '@motorent/contracts/bike-colors';
import { photoColorRequestSchema, type Photo } from '@motorent/contracts/photos';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiUrl, ownerUser, photoFixture, problem, signedInAs } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { BikeModelPhotos } from './bike-model-photos';

const PUBLIC_URL = 'http://127.0.0.1:9090/motorent-public/bike-models/model-1/a.jpg';

const modelPhoto = (overrides: Partial<Photo> = {}) =>
  photoFixture({
    id: 'photo-7',
    kind: 'BIKE_MODEL',
    ownerType: 'BIKE_MODEL',
    ownerId: 'model-1',
    ...overrides,
  });

/** The name of the colour select of the model's nth photo. */
const colorOf = (n: number) => `Màu xe trong ảnh: Honda Lead, ảnh ${n}`;

describe('BikeModelPhotos', () => {
  it('names each colour select after its photo', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/photos'), () =>
        HttpResponse.json({ data: [modelPhoto(), modelPhoto({ id: 'photo-8' })] }),
      ),
      http.post(apiUrl('/photos/:id/view'), () =>
        HttpResponse.json({ url: PUBLIC_URL, expiresAt: null }),
      ),
    );
    renderWithProviders(<BikeModelPhotos modelId="model-1" modelName="Honda Lead" />);
    expect(await screen.findByRole('combobox', { name: colorOf(1) })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: colorOf(2) })).toBeInTheDocument();
  });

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

  it('saves the colour of a photo as soon as it is chosen', async () => {
    const sent: unknown[] = [];
    let color: BikeColor | null = null;
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/photos'), () => HttpResponse.json({ data: [modelPhoto({ color })] })),
      http.post(apiUrl('/photos/:id/view'), () =>
        HttpResponse.json({ url: PUBLIC_URL, expiresAt: null }),
      ),
      http.put(apiUrl('/photos/:id/color'), async ({ request }) => {
        const body = photoColorRequestSchema.parse(await request.json());
        sent.push(body);
        color = body.color;
        return HttpResponse.json(modelPhoto({ color }));
      }),
    );
    renderWithProviders(<BikeModelPhotos modelId="model-1" modelName="Honda Lead" />);
    const select = await screen.findByRole('combobox', { name: colorOf(1) });
    expect(select).toHaveValue('');
    expect(within(select).getAllByRole('option')[0]).toHaveTextContent(
      translateVi('fleet.photos.anyColor'),
    );
    const user = userEvent.setup();
    await user.selectOptions(select, 'RED');
    await waitFor(() => expect(sent).toEqual([{ color: 'RED' }]));
    expect(select).toHaveValue('RED');
    await user.selectOptions(select, '');
    await waitFor(() => expect(sent).toEqual([{ color: 'RED' }, { color: null }]));
    expect(select).toHaveValue('');
  });

  it('puts the old colour back and says why when saving fails', async () => {
    const answer = Promise.withResolvers<void>();
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/photos'), () =>
        HttpResponse.json({ data: [modelPhoto({ color: 'WHITE' })] }),
      ),
      http.post(apiUrl('/photos/:id/view'), () =>
        HttpResponse.json({ url: PUBLIC_URL, expiresAt: null }),
      ),
      http.put(apiUrl('/photos/:id/color'), async () => {
        await answer.promise;
        return problem(403, 'FORBIDDEN');
      }),
    );
    renderWithProviders(<BikeModelPhotos modelId="model-1" modelName="Honda Lead" />);
    const select = await screen.findByRole('combobox', { name: colorOf(1) });
    await userEvent.setup().selectOptions(select, 'RED');
    // The choice shows while it is being saved.
    expect(select).toHaveValue('RED');
    answer.resolve();
    expect(await screen.findByText(translateVi('errors.FORBIDDEN'))).toBeInTheDocument();
    expect(select).toHaveValue('WHITE');
  });
});
