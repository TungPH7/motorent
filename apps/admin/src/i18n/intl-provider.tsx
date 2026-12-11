import type { ReactNode } from 'react';
import { IntlProvider as UseIntlProvider } from 'use-intl';
import { LOCALE, TIME_ZONE } from '~/config/app-config';
import messages from './messages/vi.json';

/** Vietnamese messages and the shop's time zone for every formatted date, number and text. */
export function IntlProvider({ children }: { children: ReactNode }) {
  return (
    <UseIntlProvider locale={LOCALE} messages={messages} timeZone={TIME_ZONE}>
      {children}
    </UseIntlProvider>
  );
}
