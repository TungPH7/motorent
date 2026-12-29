import type { Locale } from '~/config/i18n';

/**
 * French writes a space before : ; ! ? and inside « ». Typed as a plain one, it lets a large title
 * break there and a line start with the mark: it becomes a space that does not break.
 */
export function keepFrenchMarks(text: string, locale: Locale): string {
  return locale === 'fr' ? text.replace(/ (?=[:;!?»])|(?<=«) /g, '\u00a0') : text;
}
