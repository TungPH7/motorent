import type { ChatApp } from '@motorent/contracts/chat';

/** Where the guest's words go in an address: letters that an address holds as they are. */
export const TEXT_PLACE = '__QUESTION__';
/** Half an emoji, cut off by an edit: no address can hold it. */
const HALF_LETTERS = /\p{Surrogate}/gu;

/** The two addresses of a chat that takes a message, and the app they open. */
export interface QuestionChat {
  app: ChatApp;
  /** The chat alone. */
  href: string;
  /** The chat with a message, TEXT_PLACE standing for it. */
  textHref: string;
}

/**
 * The address that opens the chat with the guest's words, or the chat alone when the guest wrote
 * nothing beside the greeting the box starts with.
 */
export function questionHref(
  { href, textHref }: Pick<QuestionChat, 'href' | 'textHref'>,
  greeting: string,
  text: string,
): string {
  const words = text.replace(HALF_LETTERS, '').trim();
  if (words === '' || words === greeting.trim()) return href;
  return textHref.replace(TEXT_PLACE, () => encodeURIComponent(words));
}
