import { CHAT_APPS } from '@motorent/contracts/chat';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { appColours } from './app-colours';

describe('appColours', () => {
  it('names a colour that tokens.css has, for every app', () => {
    const tokens = readFileSync(`${import.meta.dirname}/../../styles/tokens.css`, 'utf8');
    for (const app of CHAT_APPS) {
      const [, name = 'none'] = /var\((--[\w-]+)\)/.exec(JSON.stringify(appColours(app))) ?? [];
      expect(tokens, app).toContain(`${name}: #`);
    }
  });
});
