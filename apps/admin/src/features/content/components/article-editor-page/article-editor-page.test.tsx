import {
  ARTICLE_BODY_MAX_CHARS,
  EMPTY_ARTICLE_BODY,
  type ArticleBody,
} from '@motorent/contracts/article-body';
import type { SiteLocale } from '@motorent/contracts/locales';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  articleFixture,
  articleTargetsFixture,
  translationFixture,
} from '~/testing/article-fixtures';
import { LocationProbe } from '~/testing/location-probe';
import { apiUrl, ownerUser, photoFixture, problem, signedInAs } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ArticleEditorPage } from './article-editor-page';

function renderAt(route: string) {
  return renderWithProviders(
    <>
      <LocationProbe />
      <Routes>
        <Route path="/content/new" element={<ArticleEditorPage />} />
        <Route path="/content/:id" element={<ArticleEditorPage />} />
        <Route path="/content" element={<p>list page</p>} />
      </Routes>
    </>,
    { route },
  );
}

const field = (key: string) => translateVi(`content.fields.${key}`);
const tab = (locale: SiteLocale) => screen.getByRole('tab', { name: new RegExp(`^${locale} · `) });
const save = () => screen.getByRole('button', { name: translateVi('content.saveDraft') });
const preview = () => screen.getByRole('button', { name: translateVi('content.preview') });
const location = () => screen.getByTestId('location');

const SAVED = articleFixture([
  translationFixture('vi', { title: 'Tiêu đề vi', slug: 'tieu-de-vi', revision: 3 }),
  translationFixture('en', { title: 'Title en', slug: 'title-en', revision: 1 }),
]);

/** The article loads from the api; PUTs are left to the test. */
function serveArticle(article = SAVED) {
  mswServer.use(http.get(apiUrl(`/articles/${article.id}`), () => HttpResponse.json(article)));
}

afterEach(() => vi.restoreAllMocks());

describe('ArticleEditorPage', () => {
  it('creates the article on the first save and moves to its address', async () => {
    let sent: unknown;
    const created = articleFixture([
      translationFixture('vi', { title: 'Thuê xe máy', slug: 'thue-xe-may', description: 'Mô tả' }),
    ]);
    mswServer.use(
      http.post(apiUrl('/articles'), async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(created, { status: 201 });
      }),
      http.get(apiUrl('/articles/a1'), () => HttpResponse.json(created)),
    );
    renderAt('/content/new');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), 'Thuê xe máy');
    await user.type(screen.getByLabelText(field('description')), 'Mô tả');
    await user.click(save());

    await waitFor(() => expect(location()).toHaveTextContent('/content/a1?tab=vi'));
    expect(sent).toEqual({
      target: { kind: 'GUIDE' },
      locale: 'vi',
      draft: {
        title: 'Thuê xe máy',
        slug: 'thue-xe-may',
        description: 'Mô tả',
        body: EMPTY_ARTICLE_BODY,
      },
    });
    // Moving to the saved article is not leaving unsaved work.
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await screen.findByLabelText(field('title'))).toHaveValue('Thuê xe máy');
  });

  it("keeps each tab's typing when switching tabs", async () => {
    serveArticle();
    renderAt('/content/a1?tab=vi');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), ' sửa');
    await user.click(tab('en'));
    expect(location()).toHaveTextContent('/content/a1?tab=en');
    await user.type(await screen.findByLabelText(field('title')), ' more');
    expect(screen.getByLabelText(field('title'))).toHaveValue('Title en more');
    await user.click(tab('vi'));
    expect(screen.getByLabelText(field('title'))).toHaveValue('Tiêu đề vi sửa');
    await user.click(tab('en'));
    expect(screen.getByLabelText(field('title'))).toHaveValue('Title en more');
    // A tab switch is not navigation away: nothing is asked.
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('saves a tab against the revision it read, and a new tab against none', async () => {
    const sent: Record<string, unknown> = {};
    serveArticle();
    mswServer.use(
      http.put(apiUrl('/articles/a1/translations/:locale'), async ({ request, params }) => {
        sent[String(params['locale'])] = await request.json();
        return HttpResponse.json(
          articleFixture([
            ...SAVED.translations,
            translationFixture('fr', { title: 'Titre', slug: 'titre', revision: 1 }),
          ]),
        );
      }),
    );
    renderAt('/content/a1?tab=vi');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), ' sửa');
    await user.click(save());
    await waitFor(() => expect(sent['vi']).toMatchObject({ baseRevision: 3 }));

    await user.click(tab('fr'));
    await user.type(await screen.findByLabelText(field('title')), 'Titre');
    expect(screen.getByLabelText(field('slug'))).toHaveValue('titre');
    await user.click(save());
    await waitFor(() =>
      expect(sent['fr']).toMatchObject({ baseRevision: null, title: 'Titre', slug: 'titre' }),
    );
    // The chip of the saved tab changes from "not written" to a draft.
    expect(await screen.findByRole('tab', { name: /^fr · Nháp/ })).toBeInTheDocument();
  });

  it('sends the Vietnamese revision the editor holds, never the one a save answered with, and none from the Vietnamese tab', async () => {
    const sent: unknown[] = [];
    const loaded = articleFixture(SAVED.translations, { viRevision: 4 });
    serveArticle(loaded);
    mswServer.use(
      http.put(apiUrl('/articles/a1/translations/:locale'), async ({ request }) => {
        sent.push(await request.json());
        // By the time of the answer the owner has saved the Vietnamese tab again.
        return HttpResponse.json(
          articleFixture(
            [
              translationFixture('vi', { revision: 3 }),
              translationFixture('en', { title: 'Title en!', slug: 'title-en', revision: 2 }),
            ],
            { viRevision: 5 },
          ),
        );
      }),
    );
    renderAt('/content/a1?tab=en');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), '!');
    await user.click(save());
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ baseRevision: 1, seenViRevision: 4 });

    // The tab started over from the answer (viRevision 5), but the Vietnamese text this editor
    // holds is still revision 4: the label must not clear for text the translator never saw.
    await user.type(screen.getByLabelText(field('title')), '?');
    await user.click(save());
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1]).toMatchObject({ baseRevision: 2, seenViRevision: 4 });

    await user.click(tab('vi'));
    await user.type(await screen.findByLabelText(field('title')), '!');
    await user.click(save());
    await waitFor(() => expect(sent).toHaveLength(3));
    expect(sent[2]).not.toHaveProperty('seenViRevision');
  });

  it('keeps the typing after a conflict', async () => {
    let served = SAVED;
    let sentRevision: unknown;
    mswServer.use(
      http.get(apiUrl('/articles/a1'), () => HttpResponse.json(served)),
      http.put(apiUrl('/articles/a1/translations/vi'), async ({ request }) => {
        sentRevision = ((await request.json()) as { baseRevision: unknown }).baseRevision;
        return problem(409, 'ARTICLE_CHANGED');
      }),
    );
    renderAt('/content/a1?tab=vi');
    const user = userEvent.setup();
    const title = await screen.findByLabelText(field('title'));
    await user.type(title, ' của tôi');
    await user.click(save());

    expect(await screen.findByText(translateVi('content.changed.title'))).toBeInTheDocument();
    expect(sentRevision).toBe(3);
    expect(screen.getByLabelText(field('title'))).toHaveValue('Tiêu đề vi của tôi');

    served = articleFixture([
      translationFixture('vi', { title: 'Bản của người khác', slug: 'tieu-de-vi', revision: 4 }),
      SAVED.translations[1]!,
    ]);
    await user.click(screen.getByRole('button', { name: translateVi('content.changed.reload') }));
    await waitFor(() =>
      expect(screen.getByLabelText(field('title'))).toHaveValue('Bản của người khác'),
    );
    expect(screen.queryByText(translateVi('content.changed.title'))).toBeNull();
  });

  it('shows the server error under the slug field', async () => {
    serveArticle();
    mswServer.use(
      http.put(apiUrl('/articles/a1/translations/vi'), () =>
        problem(409, 'CONFLICT_SLUG_TAKEN', {
          errors: [{ field: 'slug', message: 'CONFLICT_SLUG_TAKEN' }],
        }),
      ),
    );
    renderAt('/content/a1?tab=vi');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), ' sửa');
    await user.click(save());
    expect(await screen.findByText(translateVi('errors.CONFLICT_SLUG_TAKEN'))).toBeInTheDocument();
    expect(screen.getByLabelText(field('slug'))).toHaveAccessibleDescription(
      translateVi('errors.CONFLICT_SLUG_TAKEN'),
    );
  });

  it('says the image belongs to another article under the body', async () => {
    serveArticle();
    mswServer.use(
      http.put(apiUrl('/articles/a1/translations/vi'), () =>
        problem(400, 'VALIDATION_FAILED', {
          errors: [{ field: 'body', message: 'articlePhotoForeign' }],
        }),
      ),
    );
    renderAt('/content/a1?tab=vi');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), ' sửa');
    await user.click(save());
    expect(await screen.findByText(translateVi('errors.articlePhotoForeign'))).toBeInTheDocument();
  });

  it('clears a field error as soon as the field is changed', async () => {
    serveArticle();
    mswServer.use(
      http.put(apiUrl('/articles/a1/translations/vi'), () =>
        problem(409, 'CONFLICT_SLUG_TAKEN', {
          errors: [{ field: 'slug', message: 'CONFLICT_SLUG_TAKEN' }],
        }),
      ),
    );
    renderAt('/content/a1?tab=vi');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), ' sửa');
    await user.click(save());
    expect(await screen.findByText(translateVi('errors.CONFLICT_SLUG_TAKEN'))).toBeInTheDocument();
    await user.type(screen.getByLabelText(field('slug')), '-2');
    expect(screen.queryByText(translateVi('errors.CONFLICT_SLUG_TAKEN'))).toBeNull();
  });

  it('puts the errors of a first save, named under draft, under their fields', async () => {
    mswServer.use(
      http.post(apiUrl('/articles'), () =>
        problem(400, 'VALIDATION_FAILED', {
          errors: [{ field: 'draft.slug', message: 'CONFLICT_SLUG_TAKEN' }],
        }),
      ),
    );
    renderAt('/content/new');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), 'Thuê xe');
    await user.click(save());
    expect(await screen.findByLabelText(field('slug'))).toHaveAccessibleDescription(
      translateVi('errors.CONFLICT_SLUG_TAKEN'),
    );
  });

  it('keeps the typing when a refetch of the article fails', async () => {
    let failing = false;
    mswServer.use(
      http.get(apiUrl('/articles/a1'), () =>
        failing ? problem(500, 'UNKNOWN') : HttpResponse.json(SAVED),
      ),
    );
    renderAt('/content/a1?tab=vi');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), ' sửa');
    failing = true;
    // A phone that loses and regains its connection refetches the open queries.
    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('online'));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(screen.getByLabelText(field('title'))).toHaveValue('Tiêu đề vi sửa');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('fills the slug from the title until it is typed', async () => {
    renderAt('/content/new');
    const user = userEvent.setup();
    const title = await screen.findByLabelText(field('title'));
    const slug = screen.getByLabelText(field('slug'));
    await user.type(title, 'Đà Nẵng');
    expect(slug).toHaveValue('da-nang');
    await user.clear(slug);
    await user.type(slug, 'my-own');
    await user.type(title, ' đẹp');
    expect(slug).toHaveValue('my-own');
  });

  it("keeps a saved tab's address when its title changes", async () => {
    serveArticle();
    renderAt('/content/a1?tab=vi');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), ' mới');
    expect(screen.getByLabelText(field('slug'))).toHaveValue('tieu-de-vi');
  });

  it("starts a ko tab with the English tab's slug", async () => {
    serveArticle();
    renderAt('/content/a1?tab=en');
    const user = userEvent.setup();
    await screen.findByLabelText(field('title'));
    await user.click(tab('ko'));
    const slug = await screen.findByLabelText(field('slug'));
    expect(slug).toHaveValue('title-en');
    await user.type(screen.getByLabelText(field('title')), '오토바이 대여');
    expect(slug).toHaveValue('title-en');
  });

  it('counts the description against its limit', async () => {
    serveArticle();
    renderAt('/content/a1?tab=vi');
    await screen.findByLabelText(field('description'));
    expect(screen.getByText('14/160')).toBeInTheDocument();
  });

  it('shows the stale label with a way back to Vietnamese', async () => {
    serveArticle(
      articleFixture([
        translationFixture('vi', { revision: 5 }),
        translationFixture('en', { stale: true }),
      ]),
    );
    renderAt('/content/a1?tab=vi');
    const user = userEvent.setup();
    await screen.findByLabelText(field('title'));
    // The chip of the en tab also carries the words, so look inside the open tab only.
    const panel = () => within(screen.getByRole('tabpanel'));
    expect(panel().queryByText(translateVi('content.staleLabel'))).toBeNull();
    await user.click(tab('en'));
    expect(await panel().findByText(translateVi('content.staleLabel'))).toBeInTheDocument();
    await user.click(panel().getByRole('link', { name: translateVi('content.staleLink') }));
    expect(location()).toHaveTextContent('/content/a1?tab=vi');
    expect(panel().queryByText(translateVi('content.staleLabel'))).toBeNull();
  });

  it('asks before leaving with unsaved typing, and not without it', async () => {
    serveArticle();
    renderAt('/content/a1?tab=vi');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), ' sửa');
    await user.click(screen.getByRole('link', { name: translateVi('content.back') }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(translateVi('content.leave.title'))).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole('button', { name: translateVi('content.leave.stay') }),
    );
    expect(location()).toHaveTextContent('/content/a1');
    expect(screen.getByLabelText(field('title'))).toHaveValue('Tiêu đề vi sửa');

    await user.click(screen.getByRole('link', { name: translateVi('content.back') }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: translateVi('content.leave.confirm'),
      }),
    );
    expect(await screen.findByText('list page')).toBeInTheDocument();
  });

  it('leaves at once when nothing is unsaved', async () => {
    serveArticle();
    renderAt('/content/a1?tab=vi');
    const user = userEvent.setup();
    await screen.findByLabelText(field('title'));
    await user.click(screen.getByRole('link', { name: translateVi('content.back') }));
    expect(await screen.findByText('list page')).toBeInTheDocument();
  });

  it('warns the browser before the page unloads, only while something is unsaved', async () => {
    serveArticle();
    renderAt('/content/a1?tab=vi');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), ' sửa');
    const dirty = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(dirty);
    expect(dirty.defaultPrevented).toBe(true);

    await user.clear(screen.getByLabelText(field('title')));
    await user.type(screen.getByLabelText(field('title')), 'Tiêu đề vi');
    const clean = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(clean);
    expect(clean.defaultPrevented).toBe(false);
  });

  describe('preview', () => {
    const PREVIEW_URL = 'https://site.test/api/preview?token=abc';
    const answer = () =>
      http.post(apiUrl('/articles/a1/translations/vi/preview'), () =>
        HttpResponse.json({ url: PREVIEW_URL, expiresAt: '2026-12-21T05:00:00.000Z' }),
      );
    const fakeWindow = () => {
      const opened = { location: { href: '' }, close: vi.fn(), opener: {} };
      vi.spyOn(window, 'open').mockReturnValue(opened as unknown as Window);
      return opened;
    };

    it('opens the window on the click, then sends it to the address', async () => {
      serveArticle();
      mswServer.use(answer());
      const opened = fakeWindow();
      renderAt('/content/a1?tab=vi');
      const user = userEvent.setup();
      await screen.findByLabelText(field('title'));
      await user.click(preview());
      expect(window.open).toHaveBeenCalledWith('', '_blank');
      await waitFor(() => expect(opened.location.href).toBe(PREVIEW_URL));
      expect(opened.close).not.toHaveBeenCalled();
    });

    it('shows the address as a link when the browser blocks the window', async () => {
      serveArticle();
      mswServer.use(answer());
      vi.spyOn(window, 'open').mockReturnValue(null);
      renderAt('/content/a1?tab=vi');
      const user = userEvent.setup();
      await screen.findByLabelText(field('title'));
      await user.click(preview());
      expect(
        await screen.findByRole('link', { name: translateVi('content.previewLink') }),
      ).toHaveAttribute('href', PREVIEW_URL);
    });

    it('closes the window and says why when the preview fails', async () => {
      serveArticle();
      mswServer.use(
        http.post(apiUrl('/articles/a1/translations/vi/preview'), () =>
          problem(503, 'PREVIEW_UNAVAILABLE'),
        ),
      );
      const opened = fakeWindow();
      renderAt('/content/a1?tab=vi');
      const user = userEvent.setup();
      await screen.findByLabelText(field('title'));
      await user.click(preview());
      expect(
        await screen.findByText(translateVi('errors.PREVIEW_UNAVAILABLE')),
      ).toBeInTheDocument();
      expect(opened.close).toHaveBeenCalled();
    });

    it('asks to save first when the tab has typing the server has not seen', async () => {
      serveArticle();
      renderAt('/content/a1?tab=vi');
      const user = userEvent.setup();
      await user.type(await screen.findByLabelText(field('title')), ' sửa');
      expect(preview()).toBeDisabled();
      expect(screen.getByText(translateVi('content.previewNeedsSave'))).toBeInTheDocument();
    });
  });

  it('loads one article, and says why it could not', async () => {
    mswServer.use(http.get(apiUrl('/articles/a1'), () => problem(404, 'NOT_FOUND')));
    renderAt('/content/a1');
    expect(await screen.findByText(translateVi('errors.NOT_FOUND'))).toBeInTheDocument();
  });

  it('counts typing in the body as typing the server has not seen', async () => {
    serveArticle();
    renderAt('/content/a1?tab=vi');
    const body = await screen.findByRole('textbox', { name: field('body') });
    expect(preview()).toBeEnabled();
    const user = userEvent.setup();
    await user.click(body);
    await user.keyboard('Hi');
    await waitFor(() => expect(preview()).toBeDisabled());
    expect(screen.getByText(translateVi('content.previewNeedsSave'))).toBeInTheDocument();
  });

  it('starts an unreadable body empty and says so', async () => {
    const unreadable = articleFixture([
      translationFixture('vi', { title: 'Tiêu đề vi', slug: 'tieu-de-vi', revision: 3 }),
      translationFixture('en', { title: 'Title en', slug: 'title-en', body: null }),
    ]);
    serveArticle(unreadable);
    let sent: { body?: unknown } | undefined;
    mswServer.use(
      http.put(apiUrl('/articles/a1/translations/en'), async ({ request }) => {
        sent = (await request.json()) as { body?: unknown };
        return HttpResponse.json(unreadable);
      }),
    );
    renderAt('/content/a1?tab=en');
    const user = userEvent.setup();
    const body = await screen.findByRole('textbox', { name: field('body') });
    expect(screen.getByRole('alert')).toHaveTextContent(translateVi('content.bodyUnreadable'));
    expect(preview()).toBeEnabled();
    await user.click(body);
    await user.keyboard('Hi');
    await user.click(save());
    await waitFor(() => expect(sent).toBeDefined());
    expect(sent?.body).toEqual({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hi' }] }],
    });
  });

  describe('typing the body editor still holds', () => {
    /** The article loads with one image; PUTs are recorded. */
    function serveWithImage() {
      const sent: unknown[] = [];
      const body: ArticleBody = {
        type: 'doc',
        content: [
          { type: 'image', attrs: { photoId: 'p1', alt: '', caption: '' } },
          { type: 'paragraph' },
        ],
      };
      serveArticle(
        articleFixture([
          translationFixture('vi', { title: 'Tiêu đề vi', slug: 'tieu-de-vi', revision: 3, body }),
        ]),
      );
      mswServer.use(
        http.get(apiUrl('/photos'), () =>
          HttpResponse.json({
            data: [
              photoFixture({
                id: 'p1',
                kind: 'ARTICLE_IMAGE',
                ownerType: 'ARTICLE',
                ownerId: 'a1',
              }),
            ],
          }),
        ),
        http.post(apiUrl('/photos/:id/view'), () =>
          HttpResponse.json({ url: 'http://127.0.0.1:9090/p1.jpg', expiresAt: null }),
        ),
        http.put(apiUrl('/articles/a1/translations/vi'), async ({ request }) => {
          sent.push(await request.json());
          return problem(409, 'ARTICLE_CHANGED');
        }),
      );
      return sent;
    }

    it('saves the alt typed a moment ago, without a blur of the text', async () => {
      const sent = serveWithImage();
      renderAt('/content/a1?tab=vi');
      const user = userEvent.setup();
      await user.type(
        await screen.findByLabelText(translateVi('content.editor.image.alt')),
        'Xe Lead',
      );
      // A tap on the button moves the focus out of the box only; the page reads the form at once.
      fireEvent.click(save());
      await waitFor(() => expect(sent).toHaveLength(1));
      expect(sent[0]).toMatchObject({
        body: { content: [{ type: 'image', attrs: { photoId: 'p1', alt: 'Xe Lead' } }, {}] },
      });
    });

    it('saves text typed in the body without waiting for a blur', async () => {
      const sent = serveWithImage();
      renderAt('/content/a1?tab=vi');
      const user = userEvent.setup();
      await user.click(await screen.findByRole('textbox', { name: field('body') }));
      await user.keyboard('Xin chào');
      fireEvent.click(save());
      await waitFor(() => expect(sent).toHaveLength(1));
      expect(JSON.stringify(sent[0])).toContain('Xin chào');
    });

    it('asks before leaving when the body still holds typing nobody has sent yet', async () => {
      serveArticle();
      renderAt('/content/a1?tab=vi');
      const user = userEvent.setup();
      await user.click(await screen.findByRole('textbox', { name: field('body') }));
      await user.keyboard('Xin');
      fireEvent.click(screen.getByRole('link', { name: translateVi('content.back') }));
      expect(
        within(await screen.findByRole('dialog')).getByText(translateVi('content.leave.title')),
      ).toBeInTheDocument();
    });

    it('does not save while the body holds text it could not take, and says why', async () => {
      const sent = serveWithImage();
      renderAt('/content/a1?tab=vi');
      const user = userEvent.setup();
      const body = await screen.findByRole('textbox', { name: field('body') });
      await user.click(body);
      // More text than a body may hold.
      fireEvent.paste(body, {
        clipboardData: {
          types: ['text/plain'],
          getData: (type: string) =>
            type === 'text/plain' ? 'x'.repeat(ARTICLE_BODY_MAX_CHARS) : '',
        },
      });
      fireEvent.click(save());
      expect(
        await screen.findByText(translateVi('validation.articleBodyTooLong')),
      ).toBeInTheDocument();
      expect(await screen.findByText(translateVi('common.checkFields'))).toBeInTheDocument();
      expect(sent).toHaveLength(0);
      // The refused text is still unsaved work: leaving asks first.
      fireEvent.click(screen.getByRole('link', { name: translateVi('content.back') }));
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
    });
  });
});

describe('ArticleEditorPage by target', () => {
  const serveTargets = () =>
    mswServer.use(
      http.get(apiUrl('/articles/targets'), () =>
        HttpResponse.json(
          articleTargetsFixture({
            models: [{ modelId: 'm1', name: 'Honda Lead', retired: false, articleId: null }],
          }),
        ),
      ),
    );

  it('hides slug and title for a model description', async () => {
    serveTargets();
    renderAt('/content/new?model=m1');
    expect(await screen.findByLabelText(field('description'))).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Honda Lead' })).toBeInTheDocument();
    expect(screen.queryByLabelText(field('title'))).toBeNull();
    expect(screen.queryByLabelText(field('slug'))).toBeNull();
  });

  it('sends an empty title and slug for a model description', async () => {
    let sent: unknown;
    serveTargets();
    mswServer.use(
      http.post(apiUrl('/articles'), async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(articleFixture([translationFixture('vi')]), { status: 201 });
      }),
      http.get(apiUrl('/articles/a1'), () => HttpResponse.json(articleFixture([]))),
    );
    renderAt('/content/new?model=m1');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('description')), 'Xe tay ga');
    await user.click(save());
    await waitFor(() => expect(sent).toBeDefined());
    expect(sent).toMatchObject({
      target: { kind: 'MODEL', modelId: 'm1' },
      draft: { title: '', slug: '', description: 'Xe tay ga' },
    });
  });

  it('names the editor after the page', async () => {
    renderAt('/content/new?page=FAQ');
    expect(
      await screen.findByRole('heading', { name: translateVi('content.pages.FAQ') }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(field('title'))).toBeInTheDocument();
    expect(screen.queryByLabelText(field('slug'))).toBeNull();
    expect(screen.getByText(translateVi('content.faqHint'))).toBeInTheDocument();
  });

  it('names the editor of a saved description after its model', async () => {
    serveArticle(
      articleFixture([translationFixture('vi', { title: '', slug: '' })], {
        target: { kind: 'MODEL', modelId: 'm1' },
        modelName: 'Honda Lead',
      }),
    );
    renderAt('/content/a1');
    expect(await screen.findByRole('heading', { name: 'Honda Lead' })).toBeInTheDocument();
    expect(screen.queryByLabelText(field('slug'))).toBeNull();
  });

  it('creates a page with its target', async () => {
    let sent: unknown;
    mswServer.use(
      http.post(apiUrl('/articles'), async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(
          articleFixture([translationFixture('vi')], { target: { kind: 'PAGE', page: 'TERMS' } }),
          { status: 201 },
        );
      }),
      http.get(apiUrl('/articles/a1'), () =>
        HttpResponse.json(
          articleFixture([translationFixture('vi')], { target: { kind: 'PAGE', page: 'TERMS' } }),
        ),
      ),
    );
    renderAt('/content/new?page=TERMS');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), 'Điều khoản');
    await user.type(screen.getByLabelText(field('description')), 'Mô tả');
    await user.click(save());
    await waitFor(() => expect(location()).toHaveTextContent('/content/a1?tab=vi'));
    expect(sent).toEqual({
      target: { kind: 'PAGE', page: 'TERMS' },
      locale: 'vi',
      draft: { title: 'Điều khoản', slug: '', description: 'Mô tả', body: EMPTY_ARTICLE_BODY },
    });
  });

  it('sends the second writer back to the list', async () => {
    mswServer.use(http.post(apiUrl('/articles'), () => problem(409, 'CONFLICT_ARTICLE_EXISTS')));
    renderAt('/content/new?page=TERMS');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), 'Điều khoản');
    await user.click(save());
    expect(await screen.findByText(translateVi('errors.CONFLICT_ARTICLE_EXISTS'))).toBeVisible();
    await waitFor(() => expect(location()).toHaveTextContent('/content'));
    expect(screen.getByText('list page')).toBeInTheDocument();
  });

  it('shows the not-found screen for a target it cannot read', async () => {
    renderAt('/content/new?page=HOME');
    expect(await screen.findByText(translateVi('notFound.title'))).toBeInTheDocument();
    expect(screen.queryByLabelText(field('title'))).toBeNull();
  });

  it('shows the not-found screen for a model that is not in the list', async () => {
    serveTargets();
    renderAt('/content/new?model=ghost');
    expect(await screen.findByText(translateVi('notFound.title'))).toBeInTheDocument();
    expect(screen.queryByLabelText(field('description'))).toBeNull();
  });

  it('translates a FAQ without questions', async () => {
    const faq = articleFixture(
      [translationFixture('vi', { title: 'Hỏi đáp', slug: '', revision: 3 })],
      { target: { kind: 'PAGE', page: 'FAQ' } },
    );
    mswServer.use(
      signedInAs(ownerUser),
      http.post(apiUrl('/articles/a1/translations/vi/publish'), () =>
        problem(422, 'ARTICLE_NOT_PUBLISHABLE', {
          errors: [{ field: 'body', message: 'QUESTION_REQUIRED' }],
        }),
      ),
    );
    serveArticle(faq);
    renderAt('/content/a1?tab=vi');
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole('button', { name: translateVi('content.publish.publish') }),
    );
    expect(
      await screen.findByText(translateVi('content.problems.body.QUESTION_REQUIRED')),
    ).toBeInTheDocument();
  });
});

describe('ArticleEditorPage back translation', () => {
  const label = () => translateVi('content.backTranslation.summary');
  const SAVED_KO = articleFixture([
    translationFixture('vi', { revision: 2 }),
    translationFixture('ko', {
      revision: 3,
      backTranslation: 'Bản dịch cũ',
      backTranslationRevision: 2,
    }),
  ]);

  it('says the back translation is older than the draft', async () => {
    serveArticle(SAVED_KO);
    renderAt('/content/a1?tab=ko');
    await screen.findByLabelText(field('title'));
    expect(screen.getByText(label())).toBeInTheDocument();
    expect(screen.getByLabelText(translateVi('content.backTranslation.field'))).toHaveValue(
      'Bản dịch cũ',
    );
    expect(
      screen.getByText(translateVi('content.backTranslation.stale', { revision: 2 })),
    ).toBeInTheDocument();
  });

  it('sends the back translation only when it was edited', async () => {
    const sent: unknown[] = [];
    serveArticle(SAVED_KO);
    mswServer.use(
      http.put(apiUrl('/articles/a1/translations/ko'), async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json(SAVED_KO);
      }),
    );
    renderAt('/content/a1?tab=ko');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), ' sửa');
    await user.click(save());
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).not.toHaveProperty('backTranslation');

    const box = screen.getByLabelText(translateVi('content.backTranslation.field'));
    await user.clear(box);
    await user.click(save());
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1]).toMatchObject({ backTranslation: null });
  });

  it('has no back translation on the Vietnamese and English tabs', async () => {
    serveArticle(SAVED_KO);
    renderAt('/content/a1?tab=vi');
    await screen.findByLabelText(field('title'));
    expect(screen.queryByText(label())).toBeNull();
    await userEvent.setup().click(tab('en'));
    await screen.findByLabelText(field('title'));
    expect(screen.queryByText(label())).toBeNull();
  });

  it('sends the edited back translation, and shows the api refusal under the field', async () => {
    const sent: unknown[] = [];
    serveArticle(SAVED_KO);
    mswServer.use(
      http.put(apiUrl('/articles/a1/translations/ko'), async ({ request }) => {
        sent.push(await request.json());
        return sent.length === 1
          ? HttpResponse.json(SAVED_KO)
          : problem(400, 'VALIDATION_FAILED', {
              errors: [{ field: 'backTranslation', message: 'articleBackTranslationNotAllowed' }],
            });
      }),
    );
    renderAt('/content/a1?tab=ko');
    const user = userEvent.setup();
    const box = await screen.findByLabelText(translateVi('content.backTranslation.field'));
    await user.type(box, ' mới');
    await user.click(save());
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ backTranslation: 'Bản dịch cũ mới' });

    await user.type(box, '!');
    await user.click(save());
    expect(
      await screen.findByText(translateVi('errors.articleBackTranslationNotAllowed')),
    ).toBeInTheDocument();
  });

  it('keeps the details closed after the user closes it', async () => {
    serveArticle(SAVED_KO);
    renderAt('/content/a1?tab=ko');
    const user = userEvent.setup();
    await screen.findByLabelText(field('title'));
    const details = screen.getByText(label()).closest('details');
    expect(details).toHaveAttribute('open');
    await user.click(screen.getByText(label()));
    await user.type(screen.getByLabelText(field('title')), ' x');
    expect(details).not.toHaveAttribute('open');
  });
});
