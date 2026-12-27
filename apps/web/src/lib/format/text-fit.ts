import { letterUnits } from './ring-text';

/**
 * A line of SVG text that must stay inside its object: its size in the object's drawing box, and
 * how many Latin capitals fit at that size. A longer line is set smaller, never squeezed.
 */
export interface TextFit {
  size: number;
  units: number;
}

/** The font size that keeps `text` within its fit. */
export function fittedSize(text: string, { size, units }: TextFit): number {
  return size * Math.min(1, units / Math.max(1, letterUnits(text)));
}
