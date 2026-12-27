import { STORY_OBJECTS_SVG } from '~/lib/story/story-objects';

/** Built once: the objects change only with the code, and then so does their URL. */
export const dynamic = 'force-static';

/** A year, the longest a browser is told to keep a file; STORY_OBJECTS_URL changes with the sprite. */
const KEEP_SECONDS = 31_536_000;

/** The home story's objects, one sprite the frames and the scroll road draw with <use href>. */
export function GET(): Response {
  return new Response(STORY_OBJECTS_SVG, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': `public, max-age=${KEEP_SECONDS}, immutable`,
    },
  });
}
