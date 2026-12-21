import { EMPTY_ARTICLE_BODY } from '@motorent/contracts/article-body';
import {
  type Article,
  type ArticleListItem,
  type ArticleTranslation,
} from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';

const STAMP = '2026-12-20T03:00:00.000Z';

/** A translation as the api sends it; override what a test cares about. */
export function translationFixture(
  locale: SiteLocale,
  overrides: Partial<ArticleTranslation> = {},
): ArticleTranslation {
  return {
    locale,
    title: `Title ${locale}`,
    slug: `slug-${locale}`,
    description: `Description ${locale}`,
    body: EMPTY_ARTICLE_BODY,
    revision: 1,
    status: 'DRAFT',
    stale: false,
    live: null,
    updatedAt: STAMP,
    updatedBy: { id: 'u-owner', displayName: 'Chủ tiệm' },
    ...overrides,
  };
}

export function articleFixture(
  translations: ArticleTranslation[],
  overrides: Partial<Article> = {},
): Article {
  return { id: 'a1', kind: 'GUIDE', translations, createdAt: STAMP, ...overrides };
}

export function articleListItemFixture(overrides: Partial<ArticleListItem> = {}): ArticleListItem {
  return {
    id: 'a1',
    kind: 'GUIDE',
    title: 'Thuê xe máy ở Đà Nẵng',
    tabs: [],
    updatedAt: STAMP,
    ...overrides,
  };
}
