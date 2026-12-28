import 'server-only';
import { createHash } from 'node:crypto';
import { CHAT_APPS } from '@motorent/contracts/chat';
import { CHAT_APP_ICON_PATHS, PHONE_ICON_PATH } from './app-icons';

/** Where the site serves the marks (app/chat-marks.svg/route.ts), outside every page's HTML. */
export const CHAT_MARKS_PATH = '/chat-marks.svg';

/** The round speech bubble of the button a phone shows over the home hero: a line, not a shape. */
export const CHAT_BUBBLE_ID = 'BUBBLE';
const CHAT_BUBBLE_PATH = 'M21 12a8.5 8.5 0 0 1-12.6 7.4L4 20.5l1.2-4.2A8.5 8.5 0 1 1 21 12z';

/**
 * Each chat app's mark under the app's name and the handset under CALL, as definitions the dock's
 * buttons draw with <use href>. A page then carries none of the drawings, which it had in its HTML
 * and again in its payload: 1.2 to 2.4 kB gzipped with two apps. The browser fetches them once.
 */
export const CHAT_MARKS_SVG = `<svg xmlns="http://www.w3.org/2000/svg"><defs>${[
  ...CHAT_APPS.map((app) => [app, CHAT_APP_ICON_PATHS[app]] as const),
  ['CALL', PHONE_ICON_PATH] as const,
]
  .map(([id, path]) => `<path id="${id}" d="${path}"/>`)
  .join(
    '',
  )}<path id="${CHAT_BUBBLE_ID}" d="${CHAT_BUBBLE_PATH}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></defs></svg>`;

/** The marks' address, its version taken from their content: cached for good, never stale. */
export const CHAT_MARKS_URL = `${CHAT_MARKS_PATH}?v=${createHash('sha256')
  .update(CHAT_MARKS_SVG)
  .digest('hex')
  .slice(0, 8)}`;
