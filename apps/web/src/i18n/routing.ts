import { defineRouting } from 'next-intl/routing';
import { defaultLocale, locales } from '~/config/i18n';

export const routing = defineRouting({
  locales,
  defaultLocale,
  // The language comes from the path only: no guessing from the browser, no cookie (§6.6.2).
  localeDetection: false,
  localeCookie: false,
  // next-intl's Link header would name `zh`, not `zh-Hans`; plan 3 writes hreflang itself.
  alternateLinks: false,
});
