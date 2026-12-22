import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { enqueuePhoto } from '~/lib/photos/photo-queue';
import { apiUrl, ownerUser, photoFixture, problem, signedInAs } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ArticlePhotos } from './article-photos';

const text = (key: string, values?: Record<string, string | number>) =>
  translateVi(`content.editor.photos.${key}`, values);

const photo = (id: string, hidden = false) =>
  photoFixture({ id, kind: 'ARTICLE_IMAGE', ownerType: 'ARTICLE', ownerId: 'a1', hidden });

function serve(photos: ReturnType<typeof photo>[]) {
  mswServer.use(
    signedInAs(ownerUser),
    http.get(apiUrl('/photos'), ({ request }) => {
      const query = new URL(request.url).searchParams;
      expect(query.get('ownerType')).toBe('ARTICLE');
      expect(query.get('ownerId')).toBe('a1');
      return HttpResponse.json({ data: photos });
    }),
    http.post(apiUrl('/photos/:id/view'), ({ params }) =>
      HttpResponse.json({
        url: `http://127.0.0.1:9090/public/${String(params.id)}.jpg`,
        expiresAt: null,
      }),
    ),
  );
}

describe('ArticlePhotos', () => {
  it('lists the photos of the article and passes the chosen one up', async () => {
    serve([photo('p1'), photo('p2'), photo('p3', true)]);
    const onPick = vi.fn();
    renderWithProviders(<ArticlePhotos articleId="a1" onPick={onPick} />);
    const grid = await screen.findByRole('list', { name: text('title') });
    // A photo taken off the site is not offered again.
    expect(await within(grid).findAllByRole('button', { name: /^Chèn ảnh/ })).toHaveLength(2);
    expect(await screen.findByRole('img', { name: text('photoAlt', { n: 2 }) })).toHaveAttribute(
      'src',
      'http://127.0.0.1:9090/public/p2.jpg',
    );

    await userEvent.setup().click(screen.getByRole('button', { name: text('pick', { n: 2 }) }));
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'p2' }));
  });

  it('says there are no photos yet, and offers to add one for this article', async () => {
    serve([]);
    renderWithProviders(<ArticlePhotos articleId="a1" onPick={vi.fn()} />);
    expect(await screen.findByText(text('empty'))).toBeInTheDocument();
    expect(await screen.findByLabelText(text('add'))).toHaveAttribute('accept', 'image/*');
  });

  it('counts the photos still on the phone', async () => {
    serve([]);
    renderWithProviders(<ArticlePhotos articleId="a1" onPick={vi.fn()} />);
    await screen.findByText(text('empty'));
    await enqueuePhoto({
      clientId: crypto.randomUUID(),
      ownerType: 'ARTICLE',
      kind: 'ARTICLE_IMAGE',
      ownerId: 'a1',
      bytes: new Uint8Array([0xff, 0xd8]).buffer,
      takenAt: null,
      takenById: ownerUser.id,
    });
    await waitFor(() =>
      expect(screen.getByText(text('waiting', { count: 1 }))).toBeInTheDocument(),
    );
  });

  it('says so when the photos could not be loaded', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/photos'), () => problem(500, 'INTERNAL')),
    );
    renderWithProviders(<ArticlePhotos articleId="a1" onPick={vi.fn()} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(text('loadError'));
  });
});
