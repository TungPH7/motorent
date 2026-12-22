import { chatLink, DEFAULT_SECOND_APP } from '@motorent/contracts/chat';
import { describe, expect, it } from 'vitest';
import { ALL_CHANNELS, channelsOn, HANDLES } from '~/testing/chat-fixtures';
import { CHAT_ORDER, chatButtons } from './chat-buttons';

const PREFILL = 'Hello!';
const site = (overrides: Partial<Parameters<typeof chatButtons>[1]> = {}) => ({
  chatChannels: ALL_CHANNELS,
  secondApps: DEFAULT_SECOND_APP,
  phone: '+84 905 000 111',
  wechatQrUrl: null,
  ...overrides,
});
const apps = (buttons: { app: string }[]) => buttons.map((button) => button.app);

describe('chatButtons', () => {
  it.each([
    ['en', 'MESSENGER'],
    ['fr', 'MESSENGER'],
    ['ko', 'KAKAOTALK'],
    ['ja', 'LINE'],
    ['zh', 'WECHAT'],
    ['vi', 'ZALO'],
  ] as const)("shows WhatsApp and the language's app (%s)", (locale, second) => {
    const { main, more } = chatButtons(locale, site(), PREFILL);
    expect(apps(main)).toEqual(['WHATSAPP', second]);
    expect(apps(more)).toEqual(CHAT_ORDER.filter((app) => app !== 'WHATSAPP' && app !== second));
    expect(main[0]?.href).toBe(chatLink('WHATSAPP', HANDLES.WHATSAPP, PREFILL));
  });

  it("shows the app the shop chose for the language, not the language's default", () => {
    const secondApps = { ...DEFAULT_SECOND_APP, ko: 'LINE' } as const;
    const ko = chatButtons('ko', site({ secondApps }), PREFILL);
    expect(apps(ko.main)).toEqual(['WHATSAPP', 'LINE']);
    expect(apps(ko.more)).toEqual(['ZALO', 'KAKAOTALK', 'WECHAT', 'MESSENGER']);
    expect(apps(chatButtons('ja', site({ secondApps }), PREFILL).main)).toEqual([
      'WHATSAPP',
      'LINE',
    ]);
  });

  it('fills in the next app switched on when the chosen app is off', () => {
    const secondApps = { ...DEFAULT_SECOND_APP, ko: 'LINE' } as const;
    const ko = chatButtons(
      'ko',
      site({ secondApps, chatChannels: channelsOn('WHATSAPP', 'KAKAOTALK', 'ZALO', 'WECHAT') }),
      PREFILL,
    );
    expect(apps(ko.main)).toEqual(['WHATSAPP', 'ZALO']);
    expect(apps(ko.more)).toEqual(['KAKAOTALK', 'WECHAT']);
    for (const button of ko.main) expect(button.href).not.toBeNull();
  });

  it("fills in the next app switched on when the language's app is off", () => {
    const vi = chatButtons(
      'vi',
      site({ chatChannels: channelsOn('WHATSAPP', 'LINE', 'WECHAT') }),
      PREFILL,
    );
    expect(apps(vi.main)).toEqual(['WHATSAPP', 'LINE']);
    expect(apps(vi.more)).toEqual(['WECHAT']);
    const noWhatsApp = chatButtons(
      'ja',
      site({ chatChannels: channelsOn('MESSENGER', 'LINE') }),
      PREFILL,
    );
    expect(apps(noWhatsApp.main)).toEqual(['LINE', 'MESSENGER']);
  });

  it("fills in and lists by the mockup's order: WhatsApp, Zalo, KakaoTalk, LINE, WeChat, Messenger", () => {
    const en = chatButtons(
      'en',
      site({ chatChannels: channelsOn('WHATSAPP', 'KAKAOTALK', 'LINE', 'WECHAT', 'ZALO') }),
      PREFILL,
    );
    expect(apps(en.main)).toEqual(['WHATSAPP', 'ZALO']);
    expect(apps(en.more)).toEqual(['KAKAOTALK', 'LINE', 'WECHAT']);
  });

  it('has no plus without other apps or a phone', () => {
    const buttons = chatButtons(
      'vi',
      site({ chatChannels: channelsOn('WHATSAPP', 'ZALO'), phone: '' }),
      PREFILL,
    );
    expect(apps(buttons.main)).toEqual(['WHATSAPP', 'ZALO']);
    expect(buttons.more).toEqual([]);
    expect(buttons.call).toBeNull();
  });

  it('hides everything with nothing switched on and no phone', () => {
    expect(chatButtons('en', site({ chatChannels: [], phone: '' }), PREFILL)).toEqual({
      main: [],
      more: [],
      call: null,
      wechat: null,
    });
  });

  it('calls the shop by its number, and gives WeChat its id and QR instead of a link', () => {
    const buttons = chatButtons('zh', site({ wechatQrUrl: 'https://cdn.test/qr.png' }), PREFILL);
    expect(buttons.call).toBe('tel:+84905000111');
    expect(buttons.main[1]).toEqual({ app: 'WECHAT', href: null });
    expect(buttons.wechat).toEqual({ id: HANDLES.WECHAT, qrUrl: 'https://cdn.test/qr.png' });
  });
});
