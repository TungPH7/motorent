import { defaultLocale, locales, type Locale } from '~/config/i18n';

/** A language tag's first part ("zh-CN" → "zh"), lower case. */
const primaryOf = (tag: string): string => tag.split('-')[0]?.toLowerCase() ?? '';

/**
 * The site language an `Accept-Language` header prefers: the highest quality value whose first tag
 * part is a site language, in the order written for equal values. English when nothing matches.
 */
export function localeFromAcceptLanguage(header: string | null): Locale {
  if (!header) return defaultLocale;
  const ranked = header
    .split(',')
    .map((part, index) => {
      const [tag = '', ...params] = part.trim().split(';');
      const q = params.map((param) => /^\s*q\s*=\s*([\d.]+)\s*$/.exec(param)?.[1]).find(Boolean);
      const quality = q === undefined ? 1 : Number(q);
      return {
        primary: primaryOf(tag.trim()),
        quality: Number.isNaN(quality) ? 0 : quality,
        index,
      };
    })
    .filter((entry) => entry.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);
  for (const { primary } of ranked) {
    const match = locales.find((locale) => locale === primary);
    if (match) return match;
  }
  return defaultLocale;
}
