import { CHAT_APPS, chatLink } from '@motorent/contracts/chat';
import { describe, expect, it } from 'vitest';
import { ALL_CHANNELS, channelsOn, HANDLES } from '~/testing/chat-fixtures';
import { chatButtons } from './chat-buttons';

const PREFILL = 'Hello!';
const site = (overrides: Partial<Parameters<typeof chatButtons>[1]> = {}) => ({
  chatChannels: ALL_CHANNELS,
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
    expect(apps(more)).toEqual(CHAT_APPS.filter((app) => app !== 'WHATSAPP' && app !== second));
    expect(main[0]?.href).toBe(chatLink('WHATSAPP', HANDLES.WHATSAPP, PREFILL));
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
