import { getRequestConfig } from 'next-intl/server';
import { defaultLocale, isLocale } from '~/config/i18n';
import { loadMessages } from '~/lib/i18n/load-messages';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = requested && isLocale(requested) ? requested : defaultLocale;
  return { locale, messages: await loadMessages(locale) };
});
