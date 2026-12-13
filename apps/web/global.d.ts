// Types next-intl's messages from the English file. The import must stay at the top level:
// without it this file replaces the module's types instead of extending them (TS2305).
import messages from './messages/en.json';

declare module 'next-intl' {
  interface AppConfig {
    Messages: typeof messages;
  }
}
