import { describe, expect, it } from 'vitest';
import { channelsOn } from '~/testing/chat-fixtures';
import { siteFixture } from '~/testing/msw/public-api';
import { chatDockButtons } from './chat-dock-data';

const site = siteFixture({ chatChannels: channelsOn('WHATSAPP') });

describe('chatDockButtons', () => {
  it('the same site, language and message give the same buttons object', () => {
    expect(chatDockButtons(site, 'en', 'Hello')).toBe(chatDockButtons(site, 'en', 'Hello'));
  });

  it('another language gives other buttons', () => {
    expect(chatDockButtons(site, 'ko', 'Hello')).not.toBe(chatDockButtons(site, 'en', 'Hello'));
  });

  it('another prefill gives other buttons', () => {
    expect(chatDockButtons(site, 'en', 'Hi')).not.toBe(chatDockButtons(site, 'en', 'Hello'));
  });
});
