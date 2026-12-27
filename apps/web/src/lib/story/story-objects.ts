import 'server-only';
import { createHash } from 'node:crypto';
import { STORY_OBJECT_IDS, type StoryObjectId } from './story-object-ids';

/** Where the site serves the sprite (app/story-objects.svg/route.ts), outside every page's HTML. */
export const STORY_OBJECTS_PATH = '/story-objects.svg';

/** One object: its drawing box and its shapes, painted with story tokens only. */
interface StoryObject {
  viewBox: string;
  shapes: string;
}

const paint = (fill: string) => `style="fill:var(--story-color-${fill})"`;
const line = (stroke: string) => `style="fill:none;stroke:var(--story-color-${stroke})"`;

/**
 * The home story's objects, our own drawings. Their colours are `var(--story-…)` in style
 * attributes: custom properties inherit into the shadow tree of <use>, so the story's tokens paint
 * them, light or dark, and a holiday theme does not.
 */
const OBJECTS: Record<StoryObjectId, StoryObject> = {
  // The red scooter seen from the side, riding to the right: the progress road's rider.
  scooter: {
    viewBox: '0 0 60 40',
    shapes: [
      `<ellipse cx="30" cy="37" rx="24" ry="2.5" ${paint('scooter-shadow')}/>`,
      `<path d="M12 28C12 20 18 16 26 17h14c4-5 6-9 5-13l3-1c3 7 2 15-1 21l-3 4z" ${paint('scooter')}/>`,
      `<path d="M19 17c2-5 14-5 18-2v2z" ${paint('scooter-tyre')}/>`,
      `<path d="M45 4l7-2" stroke-width="2.6" stroke-linecap="round" ${line('scooter-tyre')}/>`,
      ...[14, 46].flatMap((cx) => [
        `<circle cx="${cx}" cy="30" r="7" ${paint('scooter-tyre')}/>`,
        `<circle cx="${cx}" cy="30" r="3" ${paint('scooter-hub')}/>`,
      ]),
      `<path d="M44 12l5-1" stroke-width="2" stroke-linecap="round" ${line('scooter-shine')}/>`,
    ].join(''),
  },
};

/**
 * Every object as a <symbol> under its id. A page carries none of the drawings, in its HTML or
 * its payload: the browser fetches the sprite once, after the first paint, with the story.
 */
export const STORY_OBJECTS_SVG = `<svg xmlns="http://www.w3.org/2000/svg"><defs>${STORY_OBJECT_IDS.map(
  (id) => `<symbol id="${id}" viewBox="${OBJECTS[id].viewBox}">${OBJECTS[id].shapes}</symbol>`,
).join('')}</defs></svg>`;

/** The sprite's address, its version taken from its content: cached for good, never stale. */
export const STORY_OBJECTS_URL = `${STORY_OBJECTS_PATH}?v=${createHash('sha256')
  .update(STORY_OBJECTS_SVG)
  .digest('hex')
  .slice(0, 8)}`;
