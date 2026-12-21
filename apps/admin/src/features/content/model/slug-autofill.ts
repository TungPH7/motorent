import { ARTICLE_SLUG_MAX } from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import { slugify } from '@motorent/contracts/slug';

/** Languages whose titles do not turn into a Latin address: they start from the English one. */
const FOLLOWS_ENGLISH: readonly SiteLocale[] = ['ko', 'zh', 'ja'];

/**
 * The address a tab starts with: vi, en and fr take it from the title; ko, zh and ja take the
 * English tab's address (empty while there is none).
 */
export function slugFromTitle(title: string, locale: SiteLocale, enSlug: string | null): string {
  if (FOLLOWS_ENGLISH.includes(locale)) return enSlug ?? '';
  return slugify(title, ARTICLE_SLUG_MAX);
}
