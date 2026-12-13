import { z } from 'zod';

/**
 * The public site's languages, in the order the language picker lists them (spec §4.2). Paths use
 * `zh`; the page's `lang` and `hreflang` use `zh-Hans`.
 */
export const SITE_LOCALES = ['en', 'ko', 'fr', 'zh', 'ja', 'vi'] as const;
export type SiteLocale = (typeof SITE_LOCALES)[number];
export const siteLocaleSchema = z.enum(SITE_LOCALES);
