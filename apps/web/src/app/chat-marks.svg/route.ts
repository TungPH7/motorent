import { CHAT_MARKS_SVG } from '~/lib/chat/chat-marks';

/** Built once: the marks change only with the simple-icons package, and then so does their URL. */
export const dynamic = 'force-static';

/** A year, the longest a browser is told to keep a file; CHAT_MARKS_URL changes with the marks. */
const KEEP_SECONDS = 31_536_000;

/** The chat apps' marks and the handset, one sprite the dock's buttons draw with <use href>. */
export function GET(): Response {
  return new Response(CHAT_MARKS_SVG, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': `public, max-age=${KEEP_SECONDS}, immutable`,
    },
  });
}
