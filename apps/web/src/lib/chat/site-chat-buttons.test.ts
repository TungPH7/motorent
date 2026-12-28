import { describe, expect, it } from 'vitest';
import { channelsOn } from '~/testing/chat-fixtures';
import { siteFixture } from '~/testing/msw/public-api';
import { siteChatButtons } from './site-chat-buttons';

const site = siteFixture({ chatChannels: channelsOn('WHATSAPP') });

describe('siteChatButtons', () => {
  it('the same site, language and message give the same buttons object', () => {
    expect(siteChatButtons(site, 'en', 'Hello')).toBe(siteChatButtons(site, 'en', 'Hello'));
  });

  it('another language gives other buttons', () => {
    expect(siteChatButtons(site, 'ko', 'Hello')).not.toBe(siteChatButtons(site, 'en', 'Hello'));
  });

  it('another prefill gives other buttons', () => {
    expect(siteChatButtons(site, 'en', 'Hi')).not.toBe(siteChatButtons(site, 'en', 'Hello'));
  });
});
