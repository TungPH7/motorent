import type { ChatApp } from '@motorent/contracts/chat';
import { describe, expect, it } from 'vitest';
import { channelsOn, HANDLES } from '~/testing/chat-fixtures';
import { siteFixture } from '~/testing/msw/public-api';
import { questionContact } from './question-contact';
import { questionHref } from './question-href';

const GREETING = 'Hi Tiệm Thử, ';
const contactOf = (...apps: ChatApp[]) =>
  questionContact(siteFixture({ chatChannels: channelsOn(...apps) }), 'en');
/** The address of a chat with these words. */
const write = (text: string, ...apps: ChatApp[]) => {
  const contact = contactOf(...apps);
  if (contact === null || contact.textHref === null || contact.href === null) return null;
  return questionHref(
    { ...contact, href: contact.href, textHref: contact.textHref },
    GREETING,
    text,
  );
};

describe('questionContact', () => {
  it('is WhatsApp while it is on, whose chat a plain form can open too', () => {
    expect(contactOf('WHATSAPP', 'ZALO')).toMatchObject({
      app: 'WHATSAPP',
      href: `https://wa.me/${HANDLES.WHATSAPP}`,
      formAction: `https://wa.me/${HANDLES.WHATSAPP}`,
    });
  });

  it('is the first app switched on without WhatsApp, in the order of the chat buttons', () => {
    // English pages prefer Messenger; the others follow CHAT_ORDER.
    expect(contactOf('ZALO', 'MESSENGER')?.app).toBe('MESSENGER');
    expect(contactOf('LINE', 'WECHAT', 'KAKAOTALK')?.app).toBe('KAKAOTALK');
    expect(contactOf('MESSENGER')?.formAction).toBeNull();
  });

  it('takes no words for an app that has no place for them, and has no address for WeChat', () => {
    expect(contactOf('ZALO')).toMatchObject({ href: 'https://zalo.me/0905000111', textHref: null });
    expect(contactOf('KAKAOTALK')?.textHref).toBeNull();
    expect(contactOf('WECHAT')).toMatchObject({
      app: 'WECHAT',
      href: null,
      textHref: null,
      wechat: { id: HANDLES.WECHAT, qrUrl: null },
    });
  });

  it('is null without an app', () => {
    expect(contactOf()).toBeNull();
  });
});

describe('questionHref', () => {
  it('carries the guest’s own words, line breaks, marks and long texts included', () => {
    const text = `${GREETING}đèo Hải Vân & back?\nTwo of us + 100% sure #1 $& {n}\n${'long '.repeat(900)}`;
    const href = write(text, 'WHATSAPP') ?? '';
    expect(new URL(href).searchParams.get('text')).toBe(text.trim());
    expect(href).toContain('%0A');
    expect(new URL(write(text, 'MESSENGER') ?? '').searchParams.get('text')).toBe(text.trim());
    const line = write('Hello?', 'LINE');
    expect(line).toBe('https://line.me/R/oaMessage/@tiemthu/?Hello%3F');
  });

  it('opens the chat without words when the guest wrote none', () => {
    for (const text of ['', '  \n ', GREETING, GREETING.trim()]) {
      expect(write(text, 'WHATSAPP'), JSON.stringify(text)).toBe('https://wa.me/84905000111');
    }
  });

  it('leaves out half an emoji, which no address can hold', () => {
    expect(write('ok \ud83d', 'WHATSAPP')).toBe('https://wa.me/84905000111?text=ok');
  });
});
