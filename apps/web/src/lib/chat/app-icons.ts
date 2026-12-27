import type { ChatApp } from '@motorent/contracts/chat';
import { siKakaotalk, siLine, siMessenger, siWechat, siWhatsapp, siZalo } from 'simple-icons';

/** Each app's mark (Simple Icons, CC0), drawn in a 24 × 24 box: the site serves them (lib/chat/chat-marks). */
export const CHAT_APP_ICON_PATHS: Record<ChatApp, string> = {
  WHATSAPP: siWhatsapp.path,
  MESSENGER: siMessenger.path,
  KAKAOTALK: siKakaotalk.path,
  LINE: siLine.path,
  WECHAT: siWechat.path,
  ZALO: siZalo.path,
};

/** A handset, for the call button. */
export const PHONE_ICON_PATH =
  'M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z';
