import type { ChatApp } from '@motorent/contracts/chat';
import type { PublicSite } from '@motorent/contracts/public-site';
import type { Locale } from '~/config/i18n';
import type { ChatButtons } from './chat-buttons';
import { TEXT_PLACE } from './question-href';
import { siteChatButtons } from './site-chat-buttons';

/** The chat app a guest's own question goes to. */
export interface QuestionContact {
  app: ChatApp;
  /** The chat alone; null for WeChat, which opens its QR sheet instead. */
  href: string | null;
  /** The chat with a message, TEXT_PLACE standing for it; null when the app takes none. */
  textHref: string | null;
  /** Where a form can send the message (`text`) without JavaScript: WhatsApp's address alone. */
  formAction: string | null;
  wechat: ChatButtons['wechat'];
}

/**
 * The first of the shop's chat buttons on a page: WhatsApp while it is on. Null when the shop has no
 * app on. Worked out on the server: the client gets the addresses, not the contracts' schemas.
 */
export function questionContact(site: PublicSite, locale: Locale): QuestionContact | null {
  const { main, wechat } = siteChatButtons(site, locale, '');
  const [first] = main;
  if (!first) return null;
  const withText = siteChatButtons(site, locale, TEXT_PLACE).main[0]?.href ?? null;
  return {
    ...first,
    textHref: withText?.includes(TEXT_PLACE) ? withText : null,
    formAction: first.app === 'WHATSAPP' ? first.href : null,
    wechat: first.app === 'WECHAT' ? wechat : null,
  };
}
