import { createTranslator, type Messages, type NamespaceKeys, type NestedKeyOf } from 'next-intl';
import type { Locale } from '~/config/i18n';
import { MESSAGES } from './render';

/**
 * next-intl's server calls as server components and generateMetadata use them, reading the test
 * messages: `vi.mock('next-intl/server', async () => (await import(...)).intlServerMock())`.
 */
export function intlServerMock(activeLocale: Locale = 'en') {
  return {
    getTranslations: ({
      locale,
      namespace,
    }: {
      locale: Locale;
      namespace: NamespaceKeys<Messages, NestedKeyOf<Messages>>;
    }) => Promise.resolve(createTranslator({ locale, messages: MESSAGES[locale], namespace })),
    getLocale: () => Promise.resolve(activeLocale),
    setRequestLocale: () => undefined,
  };
}
