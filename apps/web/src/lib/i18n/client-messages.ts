import type { Messages } from 'next-intl';

/**
 * The namespaces client components translate (a test keeps this list in step with the code).
 * Everything else is translated on the server and never reaches the browser.
 */
export const CLIENT_NAMESPACES = ['theme', 'language', 'chat', 'error', 'consent'] as const;

export type ClientMessages = Pick<Messages, (typeof CLIENT_NAMESPACES)[number]>;

/** The messages the layout hands to NextIntlClientProvider. */
export function clientMessages(messages: Messages): ClientMessages {
  return {
    theme: messages.theme,
    language: messages.language,
    chat: messages.chat,
    error: messages.error,
    consent: messages.consent,
  };
}
