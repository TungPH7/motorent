import { CHAT_APPS, type ChatApp } from '@motorent/contracts/chat';
import type { PublicChatChannel } from '@motorent/contracts/public-site';

/** A made-up handle per app, in the shape each app's check accepts. */
export const HANDLES: Record<ChatApp, string> = {
  WHATSAPP: '84905000111',
  MESSENGER: 'tiemthu.danang',
  KAKAOTALK: 'https://open.kakao.com/o/sTiemThu',
  LINE: 'tiemthu',
  WECHAT: 'tiemthu_dn',
  ZALO: '0905000111',
};

/** The channels the api sends: only those switched on, in CHAT_APPS order. */
export const channelsOn = (...apps: ChatApp[]): PublicChatChannel[] =>
  CHAT_APPS.filter((app) => apps.includes(app)).map((app) => ({ app, handle: HANDLES[app] }));

export const ALL_CHANNELS = channelsOn(...CHAT_APPS);
