import { z } from 'zod';
import type { SiteLocale } from './locales.js';

/** The chat apps the site can offer (spec §6.6.4); the phone is the shop's own number, apart. */
export const CHAT_APPS = ['WHATSAPP', 'MESSENGER', 'KAKAOTALK', 'LINE', 'WECHAT', 'ZALO'] as const;
export type ChatApp = (typeof CHAT_APPS)[number];
export const chatAppSchema = z.enum(CHAT_APPS);

/** WhatsApp always shows; the second app follows the page's language (spec §6.6.4). */
export const DEFAULT_SECOND_APP: Record<SiteLocale, ChatApp> = {
  en: 'MESSENGER',
  fr: 'MESSENGER',
  ko: 'KAKAOTALK',
  ja: 'LINE',
  zh: 'WECHAT',
  vi: 'ZALO',
};

const PHONE_HANDLE = /^\d{8,15}$/;

/** What a handle must look like once normalised, per app. */
const HANDLE_PATTERNS: Record<ChatApp, RegExp> = {
  WHATSAPP: PHONE_HANDLE,
  ZALO: PHONE_HANDLE,
  MESSENGER: /^[A-Za-z0-9.]{5,50}$/,
  KAKAOTALK: /^https:\/\/open\.kakao\.com\/[A-Za-z0-9/_-]+$/,
  LINE: /^[A-Za-z0-9._-]{4,20}$/,
  WECHAT: /^[A-Za-z][A-Za-z0-9_-]{5,19}$/,
};

/** A handle as stored: a phone number's digits only; a LINE id without its `@`. */
export function normalizeHandle(app: ChatApp, raw: string): string {
  const handle = raw.trim();
  if (app === 'WHATSAPP' || app === 'ZALO') return handle.replace(/[\s+\-.()]/g, '');
  if (app === 'LINE') return handle.replace(/^@/, '');
  return handle;
}

const HANDLE_MAX = 200;

/** One app's setting; a handle is checked only while the app is switched on. */
export const chatChannelSchema = z
  .strictObject({
    app: chatAppSchema,
    handle: z.string().max(HANDLE_MAX),
    enabled: z.boolean(),
  })
  .transform((channel) => ({ ...channel, handle: normalizeHandle(channel.app, channel.handle) }))
  .superRefine((channel, ctx) => {
    if (channel.enabled && !HANDLE_PATTERNS[channel.app].test(channel.handle)) {
      ctx.addIssue({ code: 'custom', path: ['handle'], params: { key: 'chatHandle' } });
    }
  });
export type ChatChannel = z.output<typeof chatChannelSchema>;

/** Every app once, in `CHAT_APPS` order, so a row's index names its app. */
export const chatChannelsSchema = z
  .array(chatChannelSchema)
  .length(CHAT_APPS.length)
  .superRefine((channels, ctx) => {
    channels.forEach((channel, index) => {
      if (channel.app !== CHAT_APPS[index]) {
        ctx.addIssue({ code: 'custom', path: [index, 'app'], params: { key: 'chatAppOrder' } });
      }
    });
  });

/** Switched off with no handle: how every app starts. */
export const EMPTY_CHAT_CHANNELS: ChatChannel[] = CHAT_APPS.map((app) => ({
  app,
  handle: '',
  enabled: false,
}));

const withText = (url: string, text: string | undefined): string =>
  text ? `${url}?text=${encodeURIComponent(text)}` : url;

/**
 * The link that opens a chat, with a ready message where the app takes one. WeChat has no such
 * link: the site shows its QR code and id instead.
 */
export function chatLink(app: ChatApp, handle: string, text?: string): string | null {
  switch (app) {
    case 'WHATSAPP':
      return withText(`https://wa.me/${handle}`, text);
    case 'MESSENGER':
      return withText(`https://m.me/${handle}`, text);
    case 'KAKAOTALK':
      return handle;
    case 'LINE':
      return `https://line.me/R/ti/p/@${handle}`;
    case 'ZALO':
      return `https://zalo.me/${handle}`;
    case 'WECHAT':
      return null;
  }
}
