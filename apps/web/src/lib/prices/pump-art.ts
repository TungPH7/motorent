import 'server-only';
import { createHash } from 'node:crypto';
import { HOURS_PER_DAY, MINUTES_PER_HOUR } from '@motorent/contracts/pricing';
import { DIAL, dialPoint, wedge } from './dial-shape';
import { LATE_EXAMPLE_MINUTES } from './late-dial';
import { PUMP_PARTS, type PumpPart } from './pump-parts';

/** Where the site serves the drawing (app/price-pump.svg/route.ts), outside the page's HTML. */
export const PUMP_ART_PATH = '/price-pump.svg';

/**
 * The colours of the pump (approved drawings "PricesPump" and "PricesPumpNight", 29/12). They live
 * in the drawing, not in the page's tokens: the page paints only the words on it.
 */
const DAY = {
  red: '#d41b2b',
  redDark: '#a91322',
  redLight: '#ec4a58',
  redBack: '#8e0f1c',
  shine: '#f36a75',
  ring: '#fffdf7',
  rim: '#c9ccd0',
  cover: '#10293b',
  plate: '#fffdf7',
  hose: '#1d1d20',
  hoseLight: '#55585f',
};
const NIGHT: typeof DAY = {
  red: '#a81623',
  redDark: '#780d18',
  redLight: '#cf3443',
  redBack: '#5e0912',
  shine: '#e0505d',
  ring: '#fbe3ae',
  rim: '#8d8f92',
  cover: '#0b1d2a',
  plate: '#e3d3ae',
  hose: '#30343b',
  hoseLight: '#6d727b',
};
/** For the test of the words' contrast on them (price-tokens.test.ts). */
export const PUMP_PAINTS = { day: DAY, night: NIGHT };
/** The same in either light. */
const INK = '#17171a';
const LINE = '#fffdf7';
const HAND = '#e11d2e';
const AXLE = '#c9ccd0';
const FREE = '#1b8a53';
const SLICES = ['#ffd978', '#ffc530', '#f6a821'] as const;
const NOZZLE = { pipe: '#6f747b', pipeLight: '#d5d8dc', grip: '#2b2e34', gripLight: '#62666e' };

const QUARTER = 6;
const { x, y, radius } = DIAL;
const at = (from: number, hour: number) => dialPoint(from, hour).join(' ');
const circle = (r: number, fill: string, dx = 0, dy = 0) =>
  `<circle cx="${x + dx}" cy="${y + dy}" r="${r}" fill="${fill}"/>`;
const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const line = (d: string, stroke: string, width: number, cap = 'round') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${cap}"/>`;
/** The white line on an edge of a slice. */
const spoke = (hour: number) => line(`M${x} ${y}L${at(radius, hour)}`, LINE, 3, 'butt');

const strokes = Array.from({ length: HOURS_PER_DAY }, (_, hour) =>
  line(
    `M${at(176, hour)}L${at(hour % QUARTER ? 184 : 188, hour)}`,
    INK,
    hour % QUARTER ? 3 : 5,
    'butt',
  ),
).join('');

/** The hose, the body, the nozzle, and the dial with its first hour free and the rest dark. */
const pump = (paint: typeof DAY) =>
  [
    line('M418 652C418 760 520 770 508 640C500 556 450 520 372 516', paint.hose, 16),
    line('M503 640C496 562 448 525 372 512', paint.hoseLight, 3.5),
    shape('M150 440h224l36 460H114z', paint.red),
    shape('M330 440h44l36 460h-55z', paint.redDark),
    shape('M160 440h16l-21.6 460h-23.2z', paint.redLight),
    shape('M366 540h34v26h-34z', paint.redBack),
    line('M418 590V560Q418 545 402 545H384', NOZZLE.pipe, 13),
    line('M418 586V560Q418 542 402 542H384', NOZZLE.pipeLight, 4),
    line('M430 604h16q9 0 9 9v24q0 9-9 9h-16', paint.hose, 6, 'butt'),
    `<rect x="403" y="584" width="30" height="74" rx="9" fill="${NOZZLE.grip}"/>`,
    `<rect x="408" y="590" width="5" height="58" rx="2.5" fill="${NOZZLE.gripLight}"/>`,
    circle(246, paint.redBack, 9, 7),
    circle(246, paint.red),
    circle(224, paint.rim),
    circle(215, paint.ring),
    circle(radius, paint.cover),
    shape(wedge(0, 1), FREE),
    spoke(0),
    spoke(1),
    strokes,
    line('M66 132A235 235 0 0 1 226 29', paint.shine, 7),
  ].join('');

const plate = ({ plate: fill }: typeof DAY) =>
  `<rect x="184" y="566" width="152" height="86" rx="8" fill="${fill}"/>`;

const slice = (fill: string) => `${shape(wedge(1, 2), fill)}${spoke(1)}${spoke(2)}`;

/** Its tip, its two sides and its tail, on the example's time; and the hub over it. */
function hand(): string {
  const hour = LATE_EXAMPLE_MINUTES / MINUTES_PER_HOUR;
  const corners = [at(160, hour), at(14, hour + 6), at(26, hour + 12), at(14, hour + 18)];
  return [
    `<path d="M${corners.join('L')}Z" fill="${HAND}" stroke="${LINE}" stroke-width="2"/>`,
    circle(17, INK),
    circle(6, AXLE),
  ].join('');
}

const PARTS: Record<PumpPart, string> = {
  'pump-day': pump(DAY),
  'pump-night': pump(NIGHT),
  'plate-day': plate(DAY),
  'plate-night': plate(NIGHT),
  'slice-1': slice(SLICES[0]),
  'slice-2': slice(SLICES[1]),
  'slice-3': slice(SLICES[2]),
  hand: hand(),
};

/** Every part as a <symbol> in the box of the whole pump, so that they lie on one another. */
export const PUMP_ART_SVG = `<svg xmlns="http://www.w3.org/2000/svg"><defs>${PUMP_PARTS.map(
  (id) => `<symbol id="${id}" viewBox="0 0 560 900">${PARTS[id]}</symbol>`,
).join('')}</defs></svg>`;

/** The drawing's address, its version taken from its content: cached for good, never stale. */
export const PUMP_ART_URL = `${PUMP_ART_PATH}?v=${createHash('sha256')
  .update(PUMP_ART_SVG)
  .digest('hex')
  .slice(0, 8)}`;
