import type { Messages } from 'next-intl';
import type { Locale } from '~/config/i18n';

/** The site's message file for a language; the one place the files are loaded from. */
export async function loadMessages(locale: Locale): Promise<Messages> {
  const imported = (await import(`../../../messages/${locale}.json`)) as { default: Messages };
  return imported.default;
}
