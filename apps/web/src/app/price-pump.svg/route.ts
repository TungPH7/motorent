import { PUMP_ART_SVG } from '~/lib/prices/pump-art';

/** Built once: the drawing changes only with the code, and then so does its URL. */
export const dynamic = 'force-static';

/** A year, the longest a browser is told to keep a file; PUMP_ART_URL changes with the drawing. */
const KEEP_SECONDS = 31_536_000;

/** The petrol pump of the prices page, whose parts the late dial draws with <use href>. */
export function GET(): Response {
  return new Response(PUMP_ART_SVG, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': `public, max-age=${KEEP_SECONDS}, immutable`,
    },
  });
}
