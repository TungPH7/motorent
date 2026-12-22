import type { SiteLocale } from '@motorent/contracts/locales';

/** Query key of the list of every article, of every kind. */
export const articleListKey = () => ['articles', 'list'] as const;

/** Query key of one article. */
export const articleKey = (id: string) => ['articles', 'one', id] as const;

/** Query key of the pages and models an article can be written for, with who has one. */
export const ARTICLE_TARGETS_KEY = ['articles', 'targets'] as const;

/** Query key of the numbers an article can take from A2. */
export const SHOP_VALUES_KEY = ['articles', 'shop-values'] as const;

/** Query key of the versions of one language of an article. */
export const articleVersionsKey = (id: string, locale: SiteLocale) =>
  ['articles', 'versions', id, locale] as const;

/** Prefix of every versions list of one article. */
export const articleVersionsPrefix = (id: string) => ['articles', 'versions', id] as const;
