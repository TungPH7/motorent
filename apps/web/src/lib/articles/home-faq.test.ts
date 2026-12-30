// @vitest-environment node
import type { ArticleBlock, ArticleInline } from '@motorent/contracts/article-body';
import type { PublicArticle } from '@motorent/contracts/public-articles';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Locale } from '~/config/i18n';
import { apiUrl, articleEntryFixture, articleFixture } from '~/testing/msw/public-api';
import { server } from '~/testing/msw/server';
import { faqItems, faqSections } from './faq-sections';

beforeEach(() => {
  vi.resetModules();
  // Draft mode is on, with a preview cookie: a read of the draft would find one.
  vi.doMock('next/headers', () => ({
    draftMode: () => Promise.resolve({ isEnabled: true }),
    cookies: () => Promise.resolve({ get: () => ({ value: 'signed-token' }) }),
  }));
  vi.doMock('next-intl/server', async () =>
    (await import('~/testing/intl-server-mock')).intlServerMock(),
  );
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

const load = () => import('./home-faq');

const ask = (question: string): ArticleBlock => ({
  type: 'heading',
  attrs: { level: 2 },
  content: [{ type: 'text', text: question }],
});
const say = (...content: string[]): ArticleBlock[] =>
  content.map((text) => ({ type: 'paragraph', content: text ? [{ type: 'text', text }] : [] }));

const FAQ = { id: 'page-FAQ', kind: 'PAGE', page: 'FAQ', slug: '', alternates: {} } as const;

/** The api with a FAQ published in one language, its body made of `content`. */
function publish(
  content: ArticleBlock[],
  { locale = 'en', ...rest }: Partial<PublicArticle> & { locale?: Locale } = {},
) {
  server.use(
    http.get(apiUrl('/articles'), () =>
      HttpResponse.json({ data: [articleEntryFixture(), articleEntryFixture({ ...FAQ, locale })] }),
    ),
    http.get(apiUrl(`/articles/${FAQ.id}/${locale}`), () =>
      HttpResponse.json(
        articleFixture({ ...FAQ, locale, body: { type: 'doc', content }, ...rest }),
      ),
    ),
  );
}

describe('homeFaqItems', () => {
  it('the first five questions with their paragraphs', async () => {
    publish([
      ...say('An introduction.'),
      ask('One?'),
      ...say('First.', '', 'Second.'),
      ...['Two?', 'Three?', 'Four?', 'Five?', 'Six?'].flatMap((question) => [
        ask(question),
        ...say('Yes.'),
      ]),
    ]);
    const { HOME_FAQ_LIMIT, homeFaqItems } = await load();
    const items = await homeFaqItems('en');
    expect(HOME_FAQ_LIMIT).toBe(5);
    expect(items.map(({ question }) => question)).toEqual([
      'One?',
      'Two?',
      'Three?',
      'Four?',
      'Five?',
    ]);
    expect(items[0]?.answer).toEqual(['First.', 'Second.']);
  });

  it('an answer without the link that leads on from it, which would be words that lead nowhere', async () => {
    const link = (text: string): ArticleInline => ({
      type: 'text',
      text,
      marks: [{ type: 'link', attrs: { href: '/en/prices' } }],
    });
    publish([
      ask('One?'),
      { type: 'paragraph', content: [{ type: 'text', text: 'See the ' }, link('price page')] },
      { type: 'paragraph', content: [link('Delivery prices')] },
    ]);
    const { homeFaqItems } = await load();
    const [item] = await homeFaqItems('en');
    expect(item?.answer).toEqual(['See the price page']);
  });

  it('the questions of the groups in the order of the page, never the name of a group', async () => {
    const askInGroup = (question: string): ArticleBlock => ({
      type: 'heading',
      attrs: { level: 3 },
      content: [{ type: 'text', text: question }],
    });
    publish([
      ask('Before you rent'),
      ...say('What to know first.'),
      askInGroup('One?'),
      ...say('First.'),
      ask('Two?'),
      ...say('Second.'),
      ask('On the road'),
      askInGroup('Three?'),
      ...say('Third.'),
    ]);
    const { homeFaqItems } = await load();
    await expect(homeFaqItems('en')).resolves.toEqual([
      { id: 'question-one', question: 'One?', answer: ['First.'] },
      { id: 'question-two', question: 'Two?', answer: ['Second.'] },
      { id: 'question-three', question: 'Three?', answer: ['Third.'] },
    ]);
  });

  it('names each question as its letter on the FAQ page, in any script', async () => {
    const body = [ask('헬멧을 주나요?'), ...say('네.'), ask('헬멧을 주나요?'), ...say('네.')];
    publish(body);
    const { homeFaqItems } = await load();
    const items = await homeFaqItems('en');
    const onPage = faqItems(faqSections({ type: 'doc', content: body }, () => ''));
    const ids = items.map(({ id }) => id);
    expect(ids).toEqual(onPage.map(({ id }) => id));
    expect(ids).toEqual(['question-헬멧을-주나요', 'question-헬멧을-주나요-2']);
  });

  it('a question whose answer has no words leaves its place to the next', async () => {
    publish([
      ask('Only a picture?'),
      { type: 'chatButtons' },
      ...['Two?', 'Three?', 'Four?', 'Five?', 'Six?'].flatMap((question) => [
        ask(question),
        ...say('Yes.'),
      ]),
    ]);
    const { homeFaqItems } = await load();
    const items = await homeFaqItems('en');
    expect(items.map(({ question }) => question)).toEqual([
      'Two?',
      'Three?',
      'Four?',
      'Five?',
      'Six?',
    ]);
  });

  it('shop values written in the language', async () => {
    const body: ArticleBlock[] = [
      ask('How much?'),
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: '+' },
          { type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: 'm1' } },
        ],
      },
    ];
    const shopValues: PublicArticle['shopValues'] = {
      'MODEL_DAY:m1': { type: 'VND', amount: 150_000 },
    };
    publish(body, { shopValues });
    const { homeFaqItems } = await load();
    expect((await homeFaqItems('en'))[0]?.answer).toEqual(['+150.000\u00a0₫']);

    vi.resetModules();
    publish(body, { shopValues, locale: 'vi' });
    const vietnamese = await (await load()).homeFaqItems('vi');
    expect(vietnamese[0]?.answer).toEqual(['+150.000\u00a0₫']);
  });

  it('[] when the FAQ is not published in the language', async () => {
    publish([ask('One?'), ...say('Yes.')], { locale: 'vi' });
    const { homeFaqItems } = await load();
    await expect(homeFaqItems('en')).resolves.toEqual([]);
    expect(console.warn).not.toHaveBeenCalled();
    // The same api does have it in Vietnamese.
    await expect(homeFaqItems('vi')).resolves.toHaveLength(1);
  });

  it('[] when the api never answered', async () => {
    server.use(http.get(apiUrl('/articles'), () => HttpResponse.json({}, { status: 503 })));
    const { homeFaqItems } = await load();
    await expect(homeFaqItems('en')).resolves.toEqual([]);
    expect(console.warn).toHaveBeenCalledWith('Home story: the FAQ could not be read');
  });

  it('[] when the FAQ itself is refused', async () => {
    publish([ask('One?'), ...say('Yes.')]);
    server.use(
      http.get(apiUrl(`/articles/${FAQ.id}/en`), () => HttpResponse.json({ body: 'no such body' })),
    );
    const { homeFaqItems } = await load();
    await expect(homeFaqItems('en')).resolves.toEqual([]);
  });

  it('never reads a draft', async () => {
    publish([ask('Published?'), ...say('Yes.')]);
    const previews = vi.fn();
    server.use(
      http.get(apiUrl('/article-previews/:token'), () => {
        previews();
        return HttpResponse.json(
          articleFixture({
            ...FAQ,
            preview: true,
            body: { type: 'doc', content: [ask('Draft?'), ...say('Not yet.')] },
          }),
        );
      }),
    );
    const { homeFaqItems } = await load();
    const items = await homeFaqItems('en');
    expect(items.map(({ question }) => question)).toEqual(['Published?']);
    expect(previews).not.toHaveBeenCalled();
  });
});
