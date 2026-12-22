import { describe, expect, it } from 'vitest';
import {
  CHAT_APPS,
  DEFAULT_SECOND_APP,
  SECOND_APP_CHOICES,
  chatChannelsSchema,
  chatLink,
  normalizeHandle,
  resolveSecondApps,
  secondAppsSchema,
  whatsAppNumber,
  type ChatChannel,
} from './chat.js';

const channels = (overrides: Partial<Record<ChatChannel['app'], Partial<ChatChannel>>>) =>
  CHAT_APPS.map((app) => ({ app, handle: '', enabled: false, ...overrides[app] }));

describe('chat channels', () => {
  it('pairs each site language with its second app (spec §6.6.4)', () => {
    expect(DEFAULT_SECOND_APP).toEqual({
      en: 'MESSENGER',
      fr: 'MESSENGER',
      ko: 'KAKAOTALK',
      ja: 'LINE',
      zh: 'WECHAT',
      vi: 'ZALO',
    });
  });

  it('keeps only the digits of a phone number', () => {
    expect(normalizeHandle('WHATSAPP', '+84 91-234 5678')).toBe('84912345678');
    expect(normalizeHandle('ZALO', ' (84) 91.234.5678 ')).toBe('84912345678');
    expect(normalizeHandle('LINE', ' @shopline ')).toBe('shopline');
  });

  it('builds each app link, the message encoded', () => {
    expect(chatLink('WHATSAPP', '84912345678', 'Xin chào & cảm ơn #1')).toBe(
      'https://wa.me/84912345678?text=Xin%20ch%C3%A0o%20%26%20c%E1%BA%A3m%20%C6%A1n%20%231',
    );
    expect(chatLink('MESSENGER', 'redride.dn', 'Hi')).toBe('https://m.me/redride.dn?text=Hi');
    expect(chatLink('LINE', 'shopline', '')).toBe('https://line.me/R/ti/p/@shopline');
    expect(chatLink('ZALO', '84912345678', 'Hi')).toBe('https://zalo.me/84912345678');
    expect(chatLink('KAKAOTALK', 'https://open.kakao.com/o/sAbc123', 'Hi')).toBe(
      'https://open.kakao.com/o/sAbc123',
    );
    expect(chatLink('WHATSAPP', '84912345678')).toBe('https://wa.me/84912345678');
    expect(chatLink('WECHAT', 'wxid_shop', 'x')).toBeNull();
  });

  it('normalises handles and takes an app switched off with no handle', () => {
    const parsed = chatChannelsSchema.parse(
      channels({ WHATSAPP: { handle: '+84 91-234 5678', enabled: true } }),
    );
    expect(parsed.find((channel) => channel.app === 'WHATSAPP')?.handle).toBe('84912345678');
    expect(parsed.filter((channel) => channel.enabled)).toHaveLength(1);
  });

  it('refuses an app switched on without a valid handle, at its own row', () => {
    const result = chatChannelsSchema.safeParse(
      channels({
        KAKAOTALK: { handle: 'https://example.com/me', enabled: true },
        ZALO: { handle: '', enabled: true },
      }),
    );
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((issue) => issue.path.join('.'));
    expect(paths).toEqual([
      `${CHAT_APPS.indexOf('KAKAOTALK')}.handle`,
      `${CHAT_APPS.indexOf('ZALO')}.handle`,
    ]);
  });

  it('wants every app once, in order', () => {
    expect(chatChannelsSchema.safeParse(channels({}).slice(1)).success).toBe(false);
    expect(chatChannelsSchema.safeParse(channels({}).reverse()).success).toBe(false);
  });

  it('reads a WhatsApp number typed the way people dial it, Vietnamese ones included', () => {
    expect(whatsAppNumber('+84 905 123 456')).toBe('84905123456');
    expect(whatsAppNumber('0905 123 456')).toBe('84905123456');
    expect(whatsAppNumber('+84 (0) 905 123 456')).toBe('84905123456');
    expect(whatsAppNumber('0044 7700 900107')).toBe('447700900107');
    expect(whatsAppNumber('+44 7700 900107')).toBe('447700900107');
    expect(whatsAppNumber('+84 905 123 456 (Zalo)')).toBeNull();
    expect(whatsAppNumber('12 345')).toBeNull();
    expect(whatsAppNumber('')).toBeNull();
  });

  it('stores a WhatsApp number dialled at home in its international form', () => {
    const parsed = chatChannelsSchema.parse(
      channels({ WHATSAPP: { handle: '0905 123 456', enabled: true } }),
    );
    expect(parsed.find((channel) => channel.app === 'WHATSAPP')?.handle).toBe('84905123456');
    expect(
      chatChannelsSchema.safeParse(
        channels({ WHATSAPP: { handle: '+84 905 123 456 (Zalo)', enabled: true } }),
      ).success,
    ).toBe(false);
  });

  it('opens a LINE official account with the message ready', () => {
    expect(chatLink('LINE', 'redride', 'Hi & hello')).toBe(
      'https://line.me/R/oaMessage/@redride/?Hi%20%26%20hello',
    );
    expect(chatLink('LINE', 'redride')).toBe('https://line.me/R/ti/p/@redride');
  });
});

describe('second chat apps', () => {
  it('offers every app but WhatsApp, which always shows', () => {
    expect(SECOND_APP_CHOICES).toEqual(CHAT_APPS.filter((app) => app !== 'WHATSAPP'));
  });

  it('needs a choice for every language and refuses WhatsApp', () => {
    expect(secondAppsSchema.safeParse(DEFAULT_SECOND_APP).success).toBe(true);
    expect(secondAppsSchema.safeParse({ ...DEFAULT_SECOND_APP, ko: 'WHATSAPP' }).success).toBe(
      false,
    );
    expect(secondAppsSchema.safeParse({ ...DEFAULT_SECOND_APP, ko: undefined }).success).toBe(
      false,
    );
  });

  it('falls back to the language default for what is missing or broken', () => {
    expect(resolveSecondApps(null)).toEqual(DEFAULT_SECOND_APP);
    expect(resolveSecondApps('nope')).toEqual(DEFAULT_SECOND_APP);
    expect(resolveSecondApps({ ko: 'LINE', ja: 'NOPE', en: 'WHATSAPP' })).toEqual({
      ...DEFAULT_SECOND_APP,
      ko: 'LINE',
      ja: 'LINE',
      en: 'MESSENGER',
    });
  });
});
