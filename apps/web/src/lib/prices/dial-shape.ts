import { HOURS_PER_DAY } from '@motorent/contracts/pricing';

/**
 * The late-return dial, in the units of its drawing ("PricesPump", 29/12): a day of 24 hours after
 * the return time, clockwise, 0 at the top.
 */
export const DIAL = {
  x: 260,
  y: 262,
  /** Of the coloured disc. */
  radius: 168,
} as const;

/** Where the dial's box stands on the wide panel, whose units the leader lines are in. */
const DIAL_LEFT = 336;
const DIAL_TOP = 104;
/** The leaders start on the red ring. */
const LEADER_RADIUS = 235;
/** They end here, just before the rules' words. */
const LEADER_END = 914;
/** Past the numbers on the ring, for a leader that would cross them. */
const CLEAR_OF_RING = 774;
/** The bend of each leader, on the line of its rule's heading. */
const FREE_BEND = [660, 75] as const;
const HOURLY_BEND = [812, 217] as const;
const DAY_BEND = [866, 441] as const;
/** The leaders start on the right half: a line from the left one would cross the dial. */
const LAST_HOURLY_START = 5;
const FIRST_DAY_START = 7;
const LAST_DAY_START = 11;

type Point = readonly [x: number, y: number];

const tenth = (value: number) => Math.round(value * 10) / 10;

/** The point of the dial at that hour, `radius` from its middle. */
export function dialPoint(radius: number, hour: number): Point {
  const angle = (hour / HOURS_PER_DAY) * 2 * Math.PI;
  return [tenth(DIAL.x + radius * Math.sin(angle)), tenth(DIAL.y - radius * Math.cos(angle))];
}

/** The slice of the disc between two hours, as a path. */
export function wedge(from: number, to: number): string {
  const { x, y, radius } = DIAL;
  const long = to - from > HOURS_PER_DAY / 2 ? 1 : 0;
  const [start, end] = [dialPoint(radius, from), dialPoint(radius, to)];
  return `M${x} ${y}L${start.join(' ')}A${radius} ${radius} 0 ${long} 1 ${end.join(' ')}Z`;
}

/** A line from the dial's ring to the words of a rule. */
export interface Leader {
  at: Point;
  path: string;
}

function leader(hour: number, [bendX, bendY]: Point, clear = false): Leader {
  const [x, y] = dialPoint(LEADER_RADIUS, hour);
  const at = [tenth(x + DIAL_LEFT), tenth(y + DIAL_TOP)] as const;
  const out = clear ? `H${CLEAR_OF_RING}` : '';
  return { at, path: `M${at.join(' ')}${out}L${bendX} ${bendY}H${LEADER_END}` };
}

export interface DialShape {
  /** The hour each slice paid by the hour starts at. */
  hours: number[];
  /** From here to the end of the day the fee stays at one day. */
  coverFrom: number;
  leaders: { free: Leader; hourly: Leader | null; day: Leader | null };
}

/** The dial for `paidUntilHour` (lib/prices/late-dial). Under an hour is free whatever it is. */
export function dialShape(paidUntilHour: number): DialShape {
  const coverFrom = Math.max(1, paidUntilHour);
  const hourly = Math.min((1 + coverFrom) / 2, LAST_HOURLY_START);
  const day = Math.max(FIRST_DAY_START, coverFrom + 1);
  return {
    hours: Array.from({ length: coverFrom - 1 }, (_, index) => index + 1),
    coverFrom,
    leaders: {
      free: leader(0.5, FREE_BEND),
      hourly: coverFrom > 1 ? leader(hourly, HOURLY_BEND, coverFrom < 4) : null,
      day: day <= LAST_DAY_START ? leader(day, DAY_BEND) : null,
    },
  };
}
