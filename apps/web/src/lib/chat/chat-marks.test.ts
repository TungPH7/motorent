import { CHAT_APPS } from '@motorent/contracts/chat';
import { describe, expect, it } from 'vitest';
import { CHAT_APP_ICON_PATHS, PHONE_ICON_PATH } from './app-icons';
import { CHAT_MARKS_PATH, CHAT_MARKS_SVG, CHAT_MARKS_URL } from './chat-marks';

const sprite = () => new DOMParser().parseFromString(CHAT_MARKS_SVG, 'image/svg+xml');

describe('CHAT_MARKS_SVG', () => {
  it("holds each app's mark and the handset under their names, for the dock's <use href>", () => {
    const svg = sprite();
    expect(svg.querySelector('parsererror')).toBeNull();
    for (const app of CHAT_APPS) {
      expect(svg.getElementById(app)?.getAttribute('d')).toBe(CHAT_APP_ICON_PATHS[app]);
    }
    expect(svg.getElementById('CALL')?.getAttribute('d')).toBe(PHONE_ICON_PATH);
  });

  it('draws nothing by itself: every mark is a definition', () => {
    const root = sprite().documentElement;
    expect(root.tagName).toBe('svg');
    expect([...root.children].map((child) => child.tagName)).toEqual(['defs']);
  });
});

describe('CHAT_MARKS_URL', () => {
  it("is the sprite's address with a version taken from its content", () => {
    expect(CHAT_MARKS_PATH).toBe('/chat-marks.svg');
    expect(CHAT_MARKS_URL).toMatch(/^\/chat-marks\.svg\?v=[0-9a-f]{8}$/);
  });
});
