import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { apiUrl, ownerUser, photoFixture, signedInAs } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { BikeModelIsland } from './bike-model-island';

const owned = { ownerType: 'BIKE_MODEL', ownerId: 'model-1' } as const;
const island = (id: string, hidden = false) =>
  photoFixture({ ...owned, id, kind: 'BIKE_ISLAND', hidden });
const render = () =>
  renderWithProviders(<BikeModelIsland modelId="model-1" modelName="Honda Lead" />);

describe('BikeModelIsland', () => {
  it('previews the newest island with the bike frame on it, and takes it off the site', async () => {
    const hidden: string[] = [];
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/photos'), () =>
        HttpResponse.json({
          data: [
            island('old', true),
            island('new', hidden.includes('new')),
            photoFixture({ ...owned, id: 'model-photo', kind: 'BIKE_MODEL' }),
          ],
        }),
      ),
      http.post(apiUrl('/photos/:id/view'), ({ params }) =>
        HttpResponse.json({
          url: `http://127.0.0.1:9090/${String(params.id)}.jpg`,
          expiresAt: null,
        }),
      ),
      http.post(apiUrl('/photos/:id/hide'), ({ params }) => {
        hidden.push(String(params.id));
        return HttpResponse.json(island('new', true));
      }),
    );
    render();
    const image = await screen.findByRole('img', {
      name: translateVi('fleet.island.alt', { name: 'Honda Lead' }),
    });
    expect(image).toHaveAttribute('src', 'http://127.0.0.1:9090/new.jpg');
    expect(screen.getByTestId('island-bike-frame')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Nên dùng PNG nền trong suốt, đảo đã cắt rời. Mặt đảo nằm ở khoảng 70 % chiều cao ảnh (tính từ trên xuống), xe đứng trong khung nét đứt. Ảnh còn bầu trời sẽ hiện thành một khung chữ nhật trên nền trời của trang.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Tải ảnh đảo')).not.toHaveAttribute('capture');
    // The island is a backdrop, never a living photo of its own.
    expect(screen.queryByText(translateVi('fleet.livingPhoto.none'))).toBeNull();
    expect(
      screen.queryByRole('button', { name: translateVi('fleet.livingPhoto.make') }),
    ).toBeNull();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Gỡ ảnh' }));
    await waitFor(() => expect(hidden).toEqual(['new']));
    await waitFor(() => expect(screen.queryByRole('img')).toBeNull());
    expect(screen.queryByRole('button', { name: 'Gỡ ảnh' })).toBeNull();
  });

  it('shows the frame on an empty sky when there is no island yet', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/photos'), () => HttpResponse.json({ data: [] })),
    );
    render();
    expect(await screen.findByText(translateVi('fleet.island.empty'))).toBeInTheDocument();
    expect(screen.getByTestId('island-bike-frame')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Gỡ ảnh' })).toBeNull();
  });

  it("places the frame where the site's island stage places the bike", () => {
    const read = (path: string) => readFileSync(join(import.meta.dirname, path), 'utf8');
    const sheet = read('bike-model-island.module.css');
    expect(sheet).toContain('width: var(--island-bike-width);');
    expect(sheet).toContain('bottom: var(--island-bike-bottom);');
    expect(sheet).toContain('aspect-ratio: var(--ratio-island);');
    const tokens = read('../../../../styles/tokens.css');
    expect(tokens).toContain('--ratio-island: 164 / 125;');
    expect(tokens).toContain('--island-bike-width: 60%;');
    expect(tokens).toContain('--island-bike-bottom: 30%;');
  });
});
