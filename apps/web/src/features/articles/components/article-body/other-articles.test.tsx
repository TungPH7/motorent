import type { ArticleBody as ArticleBodyContent } from '@motorent/contracts/article-body';
import { describe, expect, it, vi } from 'vitest';
import { articleFixture, siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { FaqBody } from '../faq-body/faq-body';
import { SiteArticlePage } from '../site-article-page/site-article-page';
import { ArticleBody } from './article-body';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/terms'),
);

const words = (text: string) => ({ type: 'text' as const, text });
const bold = (text: string) => ({ ...words(text), marks: [{ type: 'bold' as const }] });
const line = (text: string) => ({ type: 'paragraph' as const, content: [words(text)] });

/** Everything an article can hold: above all a numbered list and a warning, which a guide dresses. */
const CONTENT: ArticleBodyContent['content'] = [
  line('First words.'),
  { type: 'heading', attrs: { level: 2 }, content: [words('A section')] },
  { type: 'heading', attrs: { level: 3 }, content: [words('A part of it')] },
  {
    type: 'orderedList',
    attrs: { start: 2 },
    content: [
      {
        type: 'listItem',
        content: [{ type: 'paragraph', content: [bold('A stop.'), words(' What it is.')] }],
      },
      { type: 'listItem', content: [line('Only words')] },
    ],
  },
  { type: 'bulletList', content: [{ type: 'listItem', content: [line('A point')] }] },
  { type: 'callout', attrs: { tone: 'warning' }, content: [line('Take care.')] },
  { type: 'callout', attrs: { tone: 'info' }, content: [line('Good to know.')] },
  { type: 'image', attrs: { photoId: 'p1', alt: 'A photo', caption: 'Its caption' } },
  { type: 'map', attrs: { lat: 16.0544, lng: 108.2022, zoom: 14, label: 'Dragon Bridge' } },
  { type: 'chatButtons' },
];
const PHOTOS = { p1: { src: '/photos/articles/a1/1.jpg', width: 1600, height: 900 } };
const SITE = siteFixture({ chatChannels: [{ app: 'WHATSAPP', handle: '84905000111' }] });

/** The HTML without the hash of the stylesheets' names, which hangs on the machine's paths. */
function plainHtml(container: HTMLElement): HTMLElement {
  for (const element of container.querySelectorAll('[class]')) {
    element.setAttribute(
      'class',
      (element.getAttribute('class') ?? '').replace(/_[0-9a-f]{6}\b/g, ''),
    );
  }
  return container;
}

/** The dress of a guide (guide-body) must not reach the policies, the contact page, the FAQ and the
 * models' descriptions: this HTML was taken before guides had one. */
describe('the articles that are no guide', () => {
  it('keep the HTML of their body', () => {
    const { container } = renderWithIntl(
      <ArticleBody
        body={{ type: 'doc', content: CONTENT }}
        photos={PHOTOS}
        shopValues={{}}
        locale="en"
        chatSite={SITE}
      />,
    );
    expect(plainHtml(container)).toMatchSnapshot();
  });

  it('keep the HTML of a site page', () => {
    const { container } = renderWithIntl(
      <SiteArticlePage
        article={articleFixture({
          kind: 'PAGE',
          page: 'TERMS',
          body: { type: 'doc', content: CONTENT },
        })}
        photos={PHOTOS}
        locale="en"
        chatSite={SITE}
      />,
    );
    expect(plainHtml(container)).toMatchSnapshot();
  });

  it('keep the HTML of the FAQ', () => {
    const { container } = renderWithIntl(
      <FaqBody
        intro={CONTENT.slice(0, 1)}
        items={[{ question: 'How?', answer: CONTENT.slice(2) }]}
        photos={PHOTOS}
        shopValues={{}}
        locale="en"
        chatSite={SITE}
      />,
    );
    expect(plainHtml(container)).toMatchSnapshot();
  });
});
