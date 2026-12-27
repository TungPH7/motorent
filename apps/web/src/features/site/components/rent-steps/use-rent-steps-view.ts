'use client';

import { useId, type CSSProperties } from 'react';
import { useFirstView } from '~/lib/browser/use-first-view';
import { letterUnits } from '~/lib/format/ring-text';

/** A step on the road: its number (in the page's digits) and the post's word, its title, text. */
export interface RentStep {
  number: string;
  /** The word on the km post's red cap ("STEP"), in capitals. */
  label: string;
  title: string;
  text: string;
}

/** A message of the sample chat, with its time as the page's language writes it. */
export interface ChatMessage {
  from: 'guest' | 'shop';
  text: string;
  time: string;
}

/** Frame 4's words and data, worked out on the server (use-rent-steps). */
export interface RentStepsProps {
  title: string;
  lead: string;
  steps: readonly [RentStep, RentStep, RentStep];
  /** The sample chat: its label for screen readers, the shop's name and status, the messages. */
  chat: { label: string; shopName: string; status: string; messages: readonly ChatMessage[] };
  contract: { title: string; languages: string; checked: string };
  /** The passport stamp: the ring's running text, the three lines inside, what it says. */
  stamp: { ring: string; lines: readonly [string, string, string]; label: string };
  hotelTag: { place: string; time: string };
  keyTag: { name: string; place: string };
  /**
   * The parked bike: the hero model's cover photo (/photos/…), its depth map, and its ratio
   * ("1600 / 1067") when known; null when no model has a photo.
   */
  bike: { src: string; depthSrc: string | null; ratio: string | null } | null;
}

/** The custom property that gives the bike's box its photo's ratio (rent-steps.module.css). */
const BIKE_RATIO_PROPERTY = '--steps-bike-ratio';

/**
 * A line of SVG text that must stay inside its object: its size in the object's drawing box, and
 * how many Latin capitals fit at that size. A longer line is set smaller, never squeezed.
 */
interface TextFit {
  size: number;
  units: number;
}

/** A line inside the stamp: where it sits (its baseline), its weight and letter spacing. */
interface StampLine extends TextFit {
  y: number;
  weight: number;
  spacing: number;
}

/** The stamp's three lines inside its 200-unit box: the small top, the big middle, the bottom. */
const STAMP_LINES: readonly [StampLine, StampLine, StampLine] = [
  { size: 15, units: 7, y: 92, weight: 800, spacing: 1 },
  { size: 21, units: 8, y: 114, weight: 900, spacing: 0 },
  { size: 11.5, units: 14, y: 132, weight: 800, spacing: 1.6 },
];
/** The shop's name on the key's tag (260-unit box), beside the tag's hole. */
const KEY_NAME: TextFit = { size: 11, units: 9 };

/** The font size that keeps `text` within its fit. */
function fittedSize(text: string, { size, units }: TextFit): number {
  return size * Math.min(1, units / Math.max(1, letterUnits(text)));
}

/**
 * What frame 4's view needs besides its props: its ids (the title, the stamp's ring and ink), the
 * stamp's first-view reveal, the bike box's ratio, and the font sizes that keep the stamp's lines
 * and the key's name on their objects.
 */
export function useRentStepsView({ stamp, keyTag, bike }: RentStepsProps) {
  const id = useId();
  const { ref: stampRef, reveal: stampReveal } = useFirstView<HTMLDivElement>();
  return {
    ids: { title: `${id}-title`, ring: `${id}-ring`, ink: `${id}-ink` },
    stampRef,
    stampReveal,
    stampLines: stamp.lines.map((text, index) => {
      const line = STAMP_LINES[index] ?? STAMP_LINES[0];
      return { ...line, text, size: fittedSize(text, line) };
    }),
    keyNameSize: fittedSize(keyTag.name, KEY_NAME),
    bikeStyle:
      bike === null || bike.ratio === null
        ? undefined
        : ({ [BIKE_RATIO_PROPERTY]: bike.ratio } as CSSProperties),
  };
}
