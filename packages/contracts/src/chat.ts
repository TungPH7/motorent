import { z } from 'zod';
import { SITE_LOCALES, type SiteLocale } from './locales.js';

/** The chat apps the site can offer (spec §6.6.4); the phone is the shop's own number, apart. */
export const CHAT_APPS = ['WHATSAPP', 'MESSENGER', 'KAKAOTALK', 'LINE', 'WECHAT', 'ZALO'] as const;
export type ChatApp = (typeof CHAT_APPS)[number];
export const chatAppSchema = z.enum(CHAT_APPS);

/** What the owner may pick as a language's second app: WhatsApp always shows, so it is no choice. */
export const SECOND_APP_CHOICES = ['MESSENGER', 'KAKAOTALK', 'LINE', 'WECHAT', 'ZALO'] as const;
export type SecondAppChoice = (typeof SECOND_APP_CHOICES)[number];
const secondAppChoiceSchema = z.enum(SECOND_APP_CHOICES);

/** WhatsApp always shows; the second app follows the page's language (spec §6.6.4). */
export const DEFAULT_SECOND_APP: Record<SiteLocale, SecondAppChoice> = {
  en: 'MESSENGER',
  fr: 'MESSENGER',
  ko: 'KAKAOTALK',
  ja: 'LINE',
  zh: 'WECHAT',
  vi: 'ZALO',
};

/** The second app of every site language, as the owner sets it (ADM-SET05). */
export const secondAppsSchema = z.record(z.enum(SITE_LOCALES), secondAppChoiceSchema);

/**
 * The second apps as stored, whatever was stored: a valid choice is kept, and a language with none
 * (never saved, or since broken) takes its default. Never throws.
 */
export function resolveSecondApps(stored: unknown): Record<SiteLocale, SecondAppChoice> {
  const saved: Record<string, unknown> =
    typeof stored === 'object' && stored !== null ? { ...stored } : {};
  const pick = (locale: SiteLocale): SecondAppChoice => {
    const choice = secondAppChoiceSchema.safeParse(saved[locale]);
    return choice.success ? choice.data : DEFAULT_SECOND_APP[locale];
  };
  return Object.fromEntries(SITE_LOCALES.map((locale) => [locale, pick(locale)])) as Record<
    SiteLocale,
    SecondAppChoice
  >;
}

/** The shop's country calling code: a number dialled at home ("0905…") is a Vietnamese one. */
export const SHOP_COUNTRY_CODE = '84';

/** A number in full international form, digits only (what wa.me takes). */
const INTERNATIONAL_NUMBER = /^[1-9]\d{7,14}$/;
const PHONE_HANDLE = /^\d{8,15}$/;
/** What a phone number may hold besides digits: spaces, +, -, ., ( and ). */
const PHONE_MARKS = /[\s+\-.()]/g;

/**
 * A WhatsApp number in the form wa.me takes, from what people type: "+84 905 123 456",
 * "0905 123 456" (dialled in Vietnam), "+84 (0) 905…", "0044 7700 900107". Null when it cannot
 * be one (letters, too short or too long), so no broken link is ever made.
 */
export function whatsAppNumber(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^[\d\s+\-.()]+$/.test(trimmed)) return null;
  let digits = trimmed.replace(PHONE_MARKS, '');
  if (!trimmed.startsWith('+')) {
    if (digits.startsWith('00')) digits = digits.slice(2);
    else if (digits.startsWith('0')) digits = SHOP_COUNTRY_CODE + digits.slice(1);
  }
  // "+84 (0) 905…": the trunk 0 written after the country code.
  if (digits.startsWith(`${SHOP_COUNTRY_CODE}0`)) {
    digits = SHOP_COUNTRY_CODE + digits.slice(SHOP_COUNTRY_CODE.length + 1);
  }
  return INTERNATIONAL_NUMBER.test(digits) ? digits : null;
}

/** What a handle must look like once normalised, per app. */
const HANDLE_PATTERNS: Record<ChatApp, RegExp> = {
  WHATSAPP: INTERNATIONAL_NUMBER,
  ZALO: PHONE_HANDLE,
  MESSENGER: /^[A-Za-z0-9.]{5,50}$/,
  KAKAOTALK: /^https:\/\/open\.kakao\.com\/[A-Za-z0-9/_-]+$/,
  LINE: /^[A-Za-z0-9._-]{4,20}$/,
  WECHAT: /^[A-Za-z][A-Za-z0-9_-]{5,19}$/,
};

/**
 * A handle as stored: a WhatsApp number in international form (left as typed when it cannot be
 * one, so the check refuses it); a Zalo number's digits; a LINE id without its `@`.
 */
export function normalizeHandle(app: ChatApp, raw: string): string {
  const handle = raw.trim();
  if (app === 'WHATSAPP') return whatsAppNumber(handle) ?? handle;
  if (app === 'ZALO') return handle.replace(PHONE_MARKS, '');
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
      // An official account takes a ready message through the LINE URL scheme's oaMessage.
      return text
        ? `https://line.me/R/oaMessage/@${handle}/?${encodeURIComponent(text)}`
        : `https://line.me/R/ti/p/@${handle}`;
    case 'ZALO':
      return `https://zalo.me/${handle}`;
    case 'WECHAT':
      return null;
  }
}
