import { chatLink, type ChatApp } from '@motorent/contracts/chat';
import type { SiteLocale } from '@motorent/contracts/locales';
import type { PublicSite } from '@motorent/contracts/public-site';
import { telHref } from '~/lib/site/tel-href';

/**
 * The order apps fill a gap up front and line up behind the plus (mockup 04): WhatsApp, then the
 * apps of the shop's own country and of its nearest markets, Messenger last.
 */
export const CHAT_ORDER: readonly ChatApp[] = [
  'WHATSAPP',
  'ZALO',
  'KAKAOTALK',
  'LINE',
  'WECHAT',
  'MESSENGER',
];

/** The most chat apps shown without opening the list (§6.6.4). */
export const MAIN_APPS = 2;

/** What the chat buttons need of the shop. */
export type ChatSite = Pick<PublicSite, 'chatChannels' | 'secondApps' | 'phone' | 'wechatQrUrl'>;

/** One app's button; `href` is null for WeChat, which opens its QR sheet instead. */
export interface ChatButton {
  app: ChatApp;
  href: string | null;
}

export interface ChatButtons {
  /** Shown at once, most wanted first: WhatsApp, then the page language's app. */
  main: ChatButton[];
  /** Behind the plus button, in the shop's order. */
  more: ChatButton[];
  /** The shop's phone as a tel: link. */
  call: string | null;
  wechat: { id: string; qrUrl: string | null } | null;
}

/**
 * The floating chat buttons for a page (§6.6.4): WhatsApp and the language's app (the shop's choice in A2)
 * up front; when one is switched off, the next app switched on takes its place. Every link
 * carries the ready message where the app takes one.
 */
export function chatButtons(locale: SiteLocale, site: ChatSite, prefill: string): ChatButtons {
  const preferred: ChatApp[] = ['WHATSAPP', site.secondApps[locale]];
  const on = [...site.chatChannels].sort(
    (a, b) => CHAT_ORDER.indexOf(a.app) - CHAT_ORDER.indexOf(b.app),
  );
  const ordered = [
    ...preferred.flatMap((app) => on.filter((channel) => channel.app === app)),
    ...on.filter((channel) => !preferred.includes(channel.app)),
  ];
  const toButton = ({ app, handle }: (typeof on)[number]): ChatButton => ({
    app,
    href: chatLink(app, handle, prefill),
  });
  const wechat = on.find((channel) => channel.app === 'WECHAT');
  return {
    main: ordered.slice(0, MAIN_APPS).map(toButton),
    more: on.filter((channel) => !ordered.slice(0, MAIN_APPS).includes(channel)).map(toButton),
    call: site.phone ? telHref(site.phone) : null,
    wechat: wechat ? { id: wechat.handle, qrUrl: site.wechatQrUrl } : null,
  };
}
