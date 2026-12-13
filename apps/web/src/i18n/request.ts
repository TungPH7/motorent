import { type Messages } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { defaultLocale, isLocale } from '~/config/i18n';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = requested && isLocale(requested) ? requested : defaultLocale;
  const imported = (await import(`../../messages/${locale}.json`)) as { default: Messages };
  return { locale, messages: imported.default };
});
