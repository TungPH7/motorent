import { render, type RenderOptions, type RenderResult } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider, type Messages } from 'next-intl';
import type { ReactElement, ReactNode } from 'react';
import { defaultLocale, type Locale } from '~/config/i18n';
import en from '../../messages/en.json';
import fr from '../../messages/fr.json';
import ja from '../../messages/ja.json';
import ko from '../../messages/ko.json';
import vi from '../../messages/vi.json';
import zh from '../../messages/zh.json';

export const MESSAGES: Record<Locale, Messages> = { en, ko, fr, zh, ja, vi };

export interface RenderWithIntlOptions extends Omit<RenderOptions, 'wrapper'> {
  locale?: Locale;
}

/** Renders inside the site's providers, in `locale` (English by default). */
export function renderWithIntl(
  ui: ReactElement,
  { locale = defaultLocale, ...options }: RenderWithIntlOptions = {},
): RenderResult & { user: ReturnType<typeof userEvent.setup> } {
  function Providers({ children }: { children: ReactNode }) {
    return (
      <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
        {children}
      </NextIntlClientProvider>
    );
  }
  return { user: userEvent.setup(), ...render(ui, { wrapper: Providers, ...options }) };
}
