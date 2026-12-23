import { EMPTY_ARTICLE_BODY } from '@motorent/contracts/article-body';
import {
  SITE_PAGES,
  type Article,
  type ArticleListItem,
  type ArticleTargets,
  type ArticleTranslation,
} from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import { WEEKDAYS, type OpeningHours } from '@motorent/contracts/settings';
import type { ShopValueChoice } from '@motorent/contracts/shop-values';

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
    backTranslation: null,
    backTranslationRevision: null,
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
  return {
    id: 'a1',
    target: { kind: 'GUIDE' },
    modelName: null,
    viRevision: 1,
    translations,
    createdAt: STAMP,
    ...overrides,
  };
}

export function articleListItemFixture(overrides: Partial<ArticleListItem> = {}): ArticleListItem {
  return {
    id: 'a1',
    target: { kind: 'GUIDE' },
    modelName: null,
    title: 'Thuê xe máy ở Đà Nẵng',
    tabs: [],
    updatedAt: STAMP,
    ...overrides,
  };
}

/** What `GET /articles/targets` lists: the five pages unwritten, and the given models. */
export function articleTargetsFixture(overrides: Partial<ArticleTargets> = {}): ArticleTargets {
  return {
    pages: SITE_PAGES.map((page) => ({ page, articleId: null })),
    models: [],
    ...overrides,
  };
}

const OPENING_HOURS: OpeningHours = WEEKDAYS.map((day) => ({
  day,
  closed: day === 'SUN',
  opensAt: '08:00',
  closesAt: '20:00',
}));

/** What `GET /articles/shop-values` lists: two models with a day price, a deposit, and the shop's own. */
export const SHOP_VALUE_CHOICES: ShopValueChoice[] = [
  {
    ref: { key: 'MODEL_DAY', modelId: 'm-lead' },
    value: { type: 'VND', amount: 150_000 },
    modelName: 'Honda Lead',
  },
  {
    ref: { key: 'MODEL_DAY', modelId: 'm-vision' },
    value: { type: 'VND', amount: 130_000 },
    modelName: 'Honda Vision',
  },
  {
    ref: { key: 'MODEL_DEPOSIT', modelId: 'm-lead' },
    value: { type: 'VND', amount: 2_000_000 },
    modelName: 'Honda Lead',
  },
  {
    ref: { key: 'DELIVERY_FREE_DISTANCE', modelId: null },
    value: { type: 'DISTANCE', meters: 3_000 },
    modelName: null,
  },
  {
    ref: { key: 'OPENING_HOURS', modelId: null },
    value: { type: 'OPENING_HOURS', hours: OPENING_HOURS },
    modelName: null,
  },
];
