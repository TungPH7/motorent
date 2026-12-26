import { describe, expect, it } from 'vitest';
import { ringText } from './ring-text';

describe('ringText', () => {
  it('writes the label in capitals, each copy ending in a dot, as many times as fit', () => {
    expect(ringText('Chat on WhatsApp', 'en')).toBe('CHAT ON WHATSAPP · CHAT ON WHATSAPP · ');
    expect(ringText('Chat qua Zalo', 'vi')).toBe('CHAT QUA ZALO · CHAT QUA ZALO · ');
    expect(ringText('Chat qua WhatsApp', 'vi')).toBe('CHAT QUA WHATSAPP · '.repeat(2));
  });

  it('writes a long label once', () => {
    expect(ringText('Discuter sur WhatsApp', 'fr')).toBe('DISCUTER SUR WHATSAPP · ');
  });

  it('counts a Chinese, Japanese or Korean letter as wider than a Latin one', () => {
    expect(ringText('用微信聊天', 'zh-Hans')).toBe('用微信聊天 · '.repeat(3));
    expect(ringText('카카오톡에서 채팅', 'ko')).toBe('카카오톡에서 채팅 · '.repeat(2));
    expect(ringText('WhatsAppでチャット', 'ja')).toBe('WHATSAPPでチャット · '.repeat(2));
  });
});
