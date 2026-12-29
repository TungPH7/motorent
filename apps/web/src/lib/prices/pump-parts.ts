/** The parts of the pump's drawing (lib/prices/pump-art), as the ids of its symbols. */
export const PUMP_PARTS = [
  'pump-day',
  'pump-night',
  'plate-day',
  'plate-night',
  'slice-1',
  'slice-2',
  'slice-3',
  'hand',
] as const;
export type PumpPart = (typeof PUMP_PARTS)[number];

/** The slices paid by the hour deepen to the third. */
const DEEPEST_SLICE = 3;

/** The slice for that late hour: drawn from 1 to 2 o'clock on the dial, to be turned into place. */
export function slicePart(hour: number): PumpPart {
  return hour >= DEEPEST_SLICE ? 'slice-3' : hour === 2 ? 'slice-2' : 'slice-1';
}

/** What `<use href>` points at in the drawing served at `url`. */
export const pumpHref = (url: string, part: PumpPart) => `${url}#${part}`;
