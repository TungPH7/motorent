import type { Article, GuideDetails } from '@motorent/contracts/articles';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { articleFixture, translationFixture } from '~/testing/article-fixtures';
import { apiUrl, ownerUser, problem, signedInAs, writerUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ArticleEditorPage } from '../article-editor-page/article-editor-page';

const text = (key: string) => translateVi(`content.${key}`);
const topicLabel = () => translateVi('audit.fields.topic');
const authorLabel = () => translateVi('audit.fields.authorName');
const block = () => screen.findByRole('region', { name: text('guide.title') });
const saveButton = () => translateVi('common.save');

const translations = [
  translationFixture('vi', { title: 'Tiêu đề vi', slug: 'tieu-de-vi', revision: 3 }),
];
const guideArticle = (guide: GuideDetails) => articleFixture(translations, { guide });
const NO_TOPIC = guideArticle({ topic: null, authorName: '' });

function renderEditor(article: Article, user = ownerUser) {
  mswServer.use(
    signedInAs(user),
    http.get(apiUrl('/articles/a1'), () => HttpResponse.json(article)),
  );
  return renderWithProviders(
    <Routes>
      <Route path="/content/:id" element={<ArticleEditorPage />} />
      <Route path="/content/new" element={<ArticleEditorPage />} />
    </Routes>,
    { route: '/content/a1?tab=vi' },
  );
}

/** Answers `PUT /articles/a1/guide` with what was sent, and keeps each body. */
function serveGuideSave() {
  const sent: GuideDetails[] = [];
  mswServer.use(
    http.put(apiUrl('/articles/a1/guide'), async ({ request }) => {
      const body = (await request.json()) as GuideDetails;
      sent.push(body);
      return HttpResponse.json(guideArticle(body));
    }),
  );
  return sent;
}

const refusal = () =>
  problem(422, 'ARTICLE_NOT_PUBLISHABLE', {
    errors: [{ field: 'topic', message: 'TOPIC_REQUIRED' }],
  });

describe('GuideDetails', () => {
  it('sits above the tabs with the four topics and saves without losing what is typed', async () => {
    const sent = serveGuideSave();
    renderEditor(guideArticle({ topic: 'ROAD_TRIPS', authorName: 'Old Writer' }));
    const user = userEvent.setup();
    const region = await block();
    expect(
      region.compareDocumentPosition(screen.getByRole('tablist')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const topic = within(region).getByLabelText(topicLabel());
    const author = within(region).getByLabelText(authorLabel());
    expect(topic).toHaveValue('ROAD_TRIPS');
    expect(author).toHaveValue('Old Writer');
    expect(author).toHaveAttribute('maxlength', '60');
    expect(author).toHaveAccessibleDescription(text('guide.authorHint'));
    expect(await within(region).findByText(text('guide.liveNote'))).toBeInTheDocument();
    expect(
      within(topic)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([
      text('guide.chooseTopic'),
      'Cung đường',
      'Luật và giấy tờ',
      'Kinh nghiệm thuê xe',
      'Ăn chơi Đà Nẵng',
    ]);

    const title = screen.getByLabelText(text('fields.title'));
    await user.type(title, ' đang gõ');
    await waitFor(() => expect(topic).toBeEnabled());
    await user.selectOptions(topic, 'FOOD_OUT');
    expect(topic).toHaveValue('FOOD_OUT');
    await user.clear(author);
    await user.type(author, '  Test Writer ');
    await user.click(within(region).getByRole('button', { name: saveButton() }));

    await waitFor(() => expect(sent).toEqual([{ topic: 'FOOD_OUT', authorName: 'Test Writer' }]));
    expect(await screen.findByText(text('guide.saved'))).toBeInTheDocument();
    await waitFor(() => expect(author).toHaveValue('Test Writer'));
    expect(topic).toHaveValue('FOOD_OUT');
    expect(screen.getByLabelText(text('fields.title'))).toHaveValue('Tiêu đề vi đang gõ');
  });

  it('is only for a guide', async () => {
    renderEditor(
      articleFixture(translations, { target: { kind: 'PAGE', page: 'ABOUT' }, guide: null }),
    );
    expect(await screen.findByLabelText(text('fields.title'))).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: text('guide.title') })).toBeNull();
  });

  it('lets a writer read but not change it', async () => {
    renderEditor(guideArticle({ topic: 'LICENCE_LAW', authorName: 'Test Writer' }), writerUser);
    const region = await block();
    await screen.findByText(text('publish.writerNote'));
    expect(within(region).getByLabelText(topicLabel())).toBeDisabled();
    expect(within(region).getByLabelText(authorLabel())).toBeDisabled();
    expect(within(region).queryByRole('button')).toBeNull();
    expect(within(region).queryByText(text('guide.liveNote'))).toBeNull();
  });

  it('says under the topic that a guide on the web needs one', async () => {
    mswServer.use(http.put(apiUrl('/articles/a1/guide'), refusal));
    renderEditor(guideArticle({ topic: 'ROAD_TRIPS', authorName: '' }));
    const user = userEvent.setup();
    const region = await block();
    const topic = within(region).getByLabelText(topicLabel());
    await user.selectOptions(topic, '');
    await user.click(await within(region).findByRole('button', { name: saveButton() }));
    await waitFor(() => expect(topic).toHaveAccessibleDescription(text('guide.topicOnWeb')));
    expect(topic).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText(translateVi('errors.ARTICLE_NOT_PUBLISHABLE'))).toBeNull();
  });

  it('shows in the publish bar why a guide with no topic is refused, until one is saved', async () => {
    serveGuideSave();
    mswServer.use(http.post(apiUrl('/articles/a1/translations/vi/publish'), refusal));
    renderEditor(NO_TOPIC);
    const user = userEvent.setup();
    const region = await block();
    await user.click(await screen.findByRole('button', { name: text('publish.publish') }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      text('problems.topic.TOPIC_REQUIRED'),
    );

    await user.selectOptions(within(region).getByLabelText(topicLabel()), 'FOOD_OUT');
    await user.click(within(region).getByRole('button', { name: saveButton() }));
    await waitFor(() =>
      expect(screen.queryByText(text('problems.topic.TOPIC_REQUIRED'))).toBeNull(),
    );
  });

  it('keeps the publish bar message while the saved topic is still empty', async () => {
    const sent = serveGuideSave();
    mswServer.use(http.post(apiUrl('/articles/a1/translations/vi/publish'), refusal));
    renderEditor(NO_TOPIC);
    const user = userEvent.setup();
    const region = await block();
    await user.click(await screen.findByRole('button', { name: text('publish.publish') }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    await user.type(within(region).getByLabelText(authorLabel()), 'Test Writer');
    await user.click(within(region).getByRole('button', { name: saveButton() }));
    expect(await screen.findByText(text('guide.saved'))).toBeInTheDocument();
    expect(sent).toEqual([{ topic: null, authorName: 'Test Writer' }]);
    expect(screen.getByRole('alert')).toHaveTextContent(text('problems.topic.TOPIC_REQUIRED'));
  });

  it('keeps a choice not yet saved when the language tab is saved', async () => {
    let saves = 0;
    mswServer.use(
      http.put(apiUrl('/articles/a1/translations/vi'), () => {
        saves += 1;
        return HttpResponse.json(
          articleFixture(
            [
              translationFixture('vi', {
                title: 'Tiêu đề vi mới',
                slug: 'tieu-de-vi',
                revision: 4,
              }),
            ],
            { guide: { topic: null, authorName: '' } },
          ),
        );
      }),
    );
    renderEditor(NO_TOPIC);
    const user = userEvent.setup();
    const region = await block();
    const topic = within(region).getByLabelText(topicLabel());
    await waitFor(() => expect(topic).toBeEnabled());
    await user.selectOptions(topic, 'FOOD_OUT');
    expect(topic).toHaveValue('FOOD_OUT');
    await user.type(screen.getByLabelText(text('fields.title')), ' mới');
    await user.click(screen.getByRole('button', { name: text('saveDraft') }));
    await waitFor(() => expect(saves).toBe(1));
    expect(
      await screen.findByText(translateVi('content.saved', { language: text('locales.vi') })),
    ).toBeInTheDocument();
    expect(topic).toHaveValue('FOOD_OUT');
  });
});
