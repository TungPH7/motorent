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

/** The stamp's paper (78 × 94); its perforation: half holes of this radius, this far apart. */
const STAMP = { width: 78, height: 94, hole: 3.2, pitch: 9.5 } as const;

/**
 * A stamp's outline, torn along its perforation: a rectangle whose edges, run clockwise, bite a
 * half circle into the paper at each hole, the holes spread evenly along each edge.
 */
function perforatedEdge({ width, height, hole, pitch }: typeof STAMP): string {
  const round = (value: number) => Number(value.toFixed(2));
  const holes = (length: number) => {
    const count = Math.round(length / pitch);
    return Array.from({ length: count }, (_, index) => ((index + 0.5) * length) / count);
  };
  const bite = (x: number, y: number) => `A${hole} ${hole} 0 0 0 ${round(x)} ${round(y)}`;
  const top = holes(width).map((x) => `L${round(x - hole)} 0${bite(x + hole, 0)}`);
  const right = holes(height).map((y) => `L${width} ${round(y - hole)}${bite(width, y + hole)}`);
  const bottom = holes(width)
    .reverse()
    .map((x) => `L${round(x + hole)} ${height}${bite(x - hole, height)}`);
  const left = holes(height)
    .reverse()
    .map((y) => `L0 ${round(y + hole)}${bite(0, y - hole)}`);
  return [
    'M0 0',
    ...top,
    `L${width} 0`,
    ...right,
    `L${width} ${height}`,
    ...bottom,
    `L0 ${height}`,
    ...left,
    'Z',
  ].join('');
}

/** Waves across the plain stamp's sea, from x 11 to 67, one under the other. */
const STAMP_WAVES = [74, 79, 84].map((y) => `M11 ${y}q3.5-2.5 7 0${'t7 0'.repeat(7)}`).join('');

/** The barcode's bars, each its start and its width, in a box this tall. */
const BARCODE_BLOCK = 38;
const BARCODE_BARS: readonly (readonly [number, number])[] = [
  [0, 2],
  [6, 3],
  [13, 1],
  [18, 4],
  [26, 2],
  [32, 3],
  [39, 1],
  [44, 2],
  [52, 1],
  [57, 1],
  [65, 1],
  [70, 3],
  [77, 2],
  [83, 3],
  [90, 1],
  [95, 4],
  [103, 2],
  [109, 3],
  [116, 1],
  [121, 2],
  [129, 1],
  [134, 1],
  [142, 1],
  [147, 3],
  [154, 2],
  [160, 3],
  [167, 1],
  [172, 4],
  [180, 2],
  [186, 3],
];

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
  // A Vietnamese kilometre post (cột cây số): white face, red cap, its side in shade, on a base;
  // its shadow on the road. The frame writes the word and the number over the face.
  'km-post': {
    viewBox: '0 0 88 134',
    shapes: [
      `<ellipse cx="40" cy="126" rx="38" ry="7" ${paint('road-shadow')}/>`,
      `<path d="M70 30a32 32 0 0 0-6-18l10 4a32 32 0 0 1 4 16v86l-8 6z" ${paint('km-side')}/>`,
      `<path d="M6 120V34a32 32 0 0 1 64 0v86z" ${paint('km-face')}/>`,
      `<path d="M6 52V34a32 32 0 0 1 64 0v18z" ${paint('red')}/>`,
      `<rect x="4" y="118" width="68" height="10" rx="2" ${paint('km-base')}/>`,
    ].join(''),
  },
  // The bike's key: its blade, the black head with a red button, the ring, and the red tag with
  // its hole (the frame writes the shop's name and the city on it).
  key: {
    viewBox: '0 0 260 160',
    shapes: [
      `<path d="M150 64h70l8 6-8 6h-6v8h-8v-8h-6v10h-8v-10h-8v6h-8v-6h-26z" ${paint('key-metal')}/>`,
      `<path d="M150 70h76" stroke-width="2" ${line('key-metal-dark')}/>`,
      `<rect x="92" y="46" width="66" height="48" rx="18" ${paint('key-body')}/>`,
      `<rect x="100" y="54" width="50" height="32" rx="12" stroke-width="2" ${line('key-rim')}/>`,
      `<circle cx="112" cy="70" r="6" ${paint('red')}/>`,
      `<circle cx="70" cy="70" r="22" stroke-width="5" ${line('key-metal')}/>`,
      `<path d="M58 52a22 22 0 0 1 26-2" stroke-width="2" ${line('key-shine')}/>`,
      `<path transform="rotate(14 54 88)" fill-rule="evenodd" d="M14 84h68a12 12 0 0 1 12 12v32a12 12 0 0 1-12 12H14a12 12 0 0 1-12-12V96a12 12 0 0 1 12-12zm47 11a5 5 0 1 0 10 0a5 5 0 1 0-10 0z" ${paint('red')}/>`,
    ].join(''),
  },
  // The chat app's two read ticks after a guest's message.
  tick: {
    viewBox: '0 0 16 10',
    shapes: `<path d="M1 5.5l2.8 2.8 5.7-6.5M6.4 8.3l.6.6 7.6-7.1" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" ${line('tick')}/>`,
  },
  // A ticked box on the contract slip.
  check: {
    viewBox: '0 0 18 18',
    shapes: [
      `<rect width="18" height="18" rx="4" ${paint('slip-ink')}/>`,
      `<path d="M5.5 9l2.5 2.5 5-5" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ${line('check')}/>`,
    ].join(''),
  },
  // A signature in blue ink over the slip's line.
  signature: {
    viewBox: '0 0 150 46',
    shapes: [
      `<path d="M4 34C14 10 22 8 24 26s6 18 16-4 12-16 16 6c2 12 10 8 16-4s12-12 20 2c6 10 18 4 54-8" stroke-width="2.4" stroke-linecap="round" ${line('pen')}/>`,
      `<path d="M2 42h146" stroke-width="1.5" ${line('slip-line')}/>`,
    ].join(''),
  },
  // The string the hotel tag hangs by, from the bike's mirror.
  'tag-string': {
    viewBox: '0 0 40 30',
    shapes: `<path d="M4 2c6 12 14 20 26 26" stroke-width="1.6" ${line('tag-ink')}/>`,
  },
  // A postage stamp: white paper torn along its perforation and, in its window (5 units in from
  // each edge), a one-colour print of the Marble Mountains under the sun, over the sea. A guide's
  // cover, when it has one, is laid over the window by the frame.
  'postage-stamp': {
    viewBox: `0 0 ${STAMP.width} ${STAMP.height}`,
    shapes: [
      `<path d="${perforatedEdge(STAMP)}" ${paint('stamp-paper')}/>`,
      `<rect x="5" y="5" width="68" height="84" ${paint('stamp-tint')}/>`,
      `<rect x="8.5" y="8.5" width="61" height="77" stroke-width="1" ${line('stamp-print')}/>`,
      `<circle cx="52" cy="27" r="8" ${paint('stamp-print')}/>`,
      `<path d="M11 70c3-8 6-16 11-16s6 8 9 8 4-15 11-15 8 13 12 15 8-2 13-1v9z" ${paint('stamp-print')}/>`,
      `<path d="${STAMP_WAVES}" stroke-width="1.4" stroke-linecap="round" ${line('stamp-print')}/>`,
    ].join(''),
  },
  // A postmark: its two rings (the frame writes the city between them and the date inside), and
  // the wavy cancel lines that run on over the stamp.
  postmark: {
    viewBox: '0 0 200 100',
    shapes: [
      `<circle cx="50" cy="50" r="42" stroke-width="2" ${line('postmark')}/>`,
      `<circle cx="50" cy="50" r="30" stroke-width="2" ${line('postmark')}/>`,
      `<path d="${[30, 50, 70].map((y) => `M98 ${y}q12-8 24 0t24 0t24 0t24 0`).join('')}" stroke-width="2" ${line('postmark')}/>`,
    ].join(''),
  },
  // The arrow after a link's words. Its stroke is the link's colour: the frame sets it on the
  // drawing (stroke: currentColor), and it inherits into the shadow tree of <use>.
  arrow: {
    viewBox: '0 0 24 24',
    shapes: `<path d="M5 12h14M13 6l6 6-6 6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="fill:none"/>`,
  },
  // The barcode at the receipt's foot: bars of no meaning, it encodes nothing.
  barcode: {
    viewBox: `0 0 190 ${BARCODE_BLOCK}`,
    shapes: `<path d="${BARCODE_BARS.map(([x, width]) => `M${x} 0h${width}v${BARCODE_BLOCK}h-${width}z`).join('')}" ${paint('receipt-ink')}/>`,
  },
  // An arrow drawn by hand with the map's red marker, from the note up to the circle.
  'marker-arrow': {
    viewBox: '0 0 60 44',
    shapes: `<path d="M56 40C40 38 18 30 8 8M4 18L8 6L18 12" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" ${line('marker')}/>`,
  },
  // The emblem on an international permit's cover: a compass star in two rings. Its ink is the
  // booklet's print: the frame sets fill and stroke on the drawing (currentColor), as for the arrow.
  'idp-emblem': {
    viewBox: '0 0 64 64',
    shapes: [
      '<circle cx="32" cy="32" r="28" stroke-width="2.4" opacity="0.8" style="fill:none"/>',
      '<circle cx="32" cy="32" r="20" stroke-width="1.4" opacity="0.6" style="fill:none"/>',
      '<path d="M32 12l4 16 16 4-16 4-4 16-4-16-16-4 16-4z" opacity="0.55" style="stroke:none"/>',
    ].join(''),
  },
  // The motorbike printed on the licence card, beside its class. Its wheels are rings.
  'licence-bike': {
    viewBox: '0 0 42 24',
    shapes: [
      ...[8, 34].map(
        (cx) => `<circle cx="${cx}" cy="17" r="4.2" stroke-width="3.6" ${line('card-ink')}/>`,
      ),
      `<path d="M8 17l8-8h10l4-5h5M26 9l8 8M16 9l4 6h8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" ${line('card-ink')}/>`,
    ].join(''),
  },
  // The loop drawn by hand round the card's class, in the red of the story's marks: the card stays
  // light at night, and so does its ink.
  'marker-loop': {
    viewBox: '0 0 64 44',
    shapes: `<path d="M8 26C4 12 22 3 38 4S62 14 58 26S36 42 22 40S2 30 12 16" stroke-width="2.6" stroke-linecap="round" ${line('red')}/>`,
  },
  // A star of the rating. Its colour, full or empty, is the row's: the frame sets fill on the
  // drawing, and it inherits into the shadow tree of <use>.
  star: {
    viewBox: '0 0 24 24',
    shapes:
      '<path d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.3 6.2 20.4l1.2-6.5L2.6 9.4l6.5-.8z"/>',
  },
  // The cord the door's sign hangs by, from its hook down to the plate's two corners.
  'sign-cord': {
    viewBox: '0 0 92 26',
    shapes: [
      `<path d="M14 26L46 3L78 26" stroke-width="1.6" ${line('cord')}/>`,
      `<circle cx="46" cy="3" r="2.5" ${paint('cord')}/>`,
    ].join(''),
  },
  // The door's pull handle, a steel bar with the light down its middle.
  'door-handle': {
    viewBox: '0 0 12 150',
    shapes: [
      `<rect width="12" height="150" rx="6" ${paint('handle')}/>`,
      `<rect x="2" y="2" width="7" height="146" rx="3.5" opacity="0.5" ${paint('handle-shine')}/>`,
      `<rect x="4" y="3" width="3" height="144" rx="1.5" ${paint('handle-shine')}/>`,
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
