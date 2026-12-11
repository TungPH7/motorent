import { createTranslator } from 'use-intl';
import { LOCALE } from '~/config/app-config';
import messages from '~/i18n/messages/vi.json';

const translator = createTranslator({ locale: LOCALE, messages });

/** `t` over vi.json for tests and non-React code: `translateVi('nav.users')` → "Người dùng". */
export function translateVi(key: string, values?: Record<string, string | number>): string {
  return (translator as unknown as (k: string, v?: Record<string, string | number>) => string)(
    key,
    values,
  );
}
