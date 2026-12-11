import type messages from './messages/vi.json';

// Typed message keys for useTranslations / t(): a missing or misspelt key is a type error.
declare module 'use-intl' {
  interface AppConfig {
    Locale: 'vi';
    Messages: typeof messages;
  }
}
