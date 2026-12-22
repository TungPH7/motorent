import { describe, expect, it } from 'vitest';
import { locales } from '~/config/i18n';
import { loadMessages } from './load-messages';

describe('loadMessages', () => {
  it('loads the message file of every language, with the preview texts', async () => {
    for (const locale of locales) {
      const messages = await loadMessages(locale);
      expect(messages).toHaveProperty('preview.invalid');
    }
  });
});
