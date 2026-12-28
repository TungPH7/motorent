/** Geometry of the holiday decorations (mockup 05), in the viewBox units of each drawing. */

export const MAI_VIEW_BOX = '0 0 130 100';
export const FIREWORKS_VIEW_BOX = '0 0 150 120';
export const MOON_VIEW_BOX = '0 0 110 110';

const FULL_TURN_DEGREES = 360;
const MAI_PETALS = 5;
const MAI_PETAL_DISTANCE = 4.2;
const BURST_RAYS = 14;
const BURST_INNER_RATIO = 0.3;
const BURST_SPARK_OFFSET = 4;
const DECIMALS = 2;

/** Number of falling pieces per theme: few, so the compositor has little to do. */
export const PETAL_COLUMNS = [8, 22, 36, 50, 62, 74, 86, 95] as const;
export const SNOW_COLUMNS = [4, 12, 21, 30, 39, 47, 56, 64, 72, 81, 89, 96] as const;

export interface MaiFlower {
  x: number;
  y: number;
  scale: number;
}

export const MAI_FLOWERS: readonly MaiFlower[] = [
  { x: 40, y: 56, scale: 1 },
  { x: 58, y: 47, scale: 0.8 },
  { x: 76, y: 36, scale: 1.1 },
  { x: 70, y: 64, scale: 0.85 },
  { x: 106, y: 52, scale: 1 },
  { x: 98, y: 20, scale: 0.75 },
  { x: 120, y: 10, scale: 0.9 },
];

export interface Point {
  x: number;
  y: number;
}

/** Where the lantern hangs from, the point it swings around. */
export const LANTERN_HOOK: Point = { x: 62, y: 0 };

/** A point of a drawing as the `transform-origin` of its svg. */
export function originIn(viewBox: string, { x, y }: Point): string {
  const [left = 0, top = 0, width = 1, height = 1] = viewBox.split(' ').map(Number);
  return `${round(((x - left) / width) * 100)}% ${round(((y - top) / height) * 100)}%`;
}

function round(value: number): number {
  return Number(value.toFixed(DECIMALS));
}

/** The five petals of a mai flower, around its centre. */
export const MAI_PETAL_CENTRES: readonly Point[] = Array.from({ length: MAI_PETALS }, (_, i) => {
  const angle = (i * (FULL_TURN_DEGREES / MAI_PETALS) * Math.PI) / 180;
  return {
    x: round(Math.sin(angle) * MAI_PETAL_DISTANCE),
    y: round(-Math.cos(angle) * MAI_PETAL_DISTANCE),
  };
});

export type BurstTone = 'red' | 'gold' | 'indigo';

export interface Burst {
  centre: Point;
  radius: number;
  tone: BurstTone;
}

export const BURSTS: readonly Burst[] = [
  { centre: { x: 124, y: 30 }, radius: 19, tone: 'red' },
  { centre: { x: 84, y: 14 }, radius: 12, tone: 'gold' },
  { centre: { x: 126, y: 96 }, radius: 17, tone: 'indigo' },
];

export interface Ray {
  from: Point;
  to: Point;
  spark: Point;
}

/** The rays of a firework burst: a line from near the centre outwards, and a spark past its end. */
export function burstRays({ centre, radius }: Burst): Ray[] {
  return Array.from({ length: BURST_RAYS }, (_, i) => {
    const angle = (i * (FULL_TURN_DEGREES / BURST_RAYS) * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      from: {
        x: round(centre.x + cos * radius * BURST_INNER_RATIO),
        y: round(centre.y + sin * radius * BURST_INNER_RATIO),
      },
      to: { x: round(centre.x + cos * radius), y: round(centre.y + sin * radius) },
      spark: {
        x: round(centre.x + cos * (radius + BURST_SPARK_OFFSET)),
        y: round(centre.y + sin * (radius + BURST_SPARK_OFFSET)),
      },
    };
  });
}
