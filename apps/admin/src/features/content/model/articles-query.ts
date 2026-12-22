import type { ArticleKind } from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';

/** Query key of the article list of one kind. */
export const articleListKey = (kind: ArticleKind) => ['articles', 'list', kind] as const;

/** Query key of one article. */
export const articleKey = (id: string) => ['articles', 'one', id] as const;

/** The kind of article this screen writes: the guides are the only kind so far. */
export const EDITED_ARTICLE_KIND = 'GUIDE' satisfies ArticleKind;

/** Query key of the numbers an article can take from A2. */
export const SHOP_VALUES_KEY = ['articles', 'shop-values'] as const;

/** Query key of the versions of one language of an article. */
export const articleVersionsKey = (id: string, locale: SiteLocale) =>
  ['articles', 'versions', id, locale] as const;

/** Prefix of every versions list of one article. */
export const articleVersionsPrefix = (id: string) => ['articles', 'versions', id] as const;
