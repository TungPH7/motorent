'use client';

import type { LicenseClass } from '@motorent/contracts/fleet';
import { useId } from 'react';
import { useFirstView } from '~/lib/browser/use-first-view';
import { fittedSize, fittedSpacedSize, type SpacedFit, type TextFit } from '~/lib/format/text-fit';

/** A licence class a model may need. */
export type NeededClass = Exclude<LicenseClass, 'NONE'>;

/** Under a permit: which one it is (shorter on a phone), then whether it is valid here. */
export interface PermitCaption {
  permit: string;
  short: string;
  note: string;
}

/** Frame 7's words, worked out on the server (use-licence-desk). */
export interface LicenceDeskProps {
  title: string;
  /** The class or classes the listed models need, if any, then the visitor's permit. */
  lead: string;
  carry: string;
  /** What the licence card is, in capitals. */
  card: string;
  /** The class circled on the licence card; null unless the models need exactly one. */
  cardClass: NeededClass | null;
  /** The words printed on the two permits, the same in every language. */
  booklet: {
    convention1968: string;
    convention1949: string;
    title: string;
    titleFr: string;
    year1968: string;
    year1949: string;
  };
  captions: { ok: PermitCaption; no: PermitCaption };
  /** The two stamps, their words in capitals, and what each says to screen readers. */
  stamps: {
    ok: { ring: string; year: string; word: string; label: string };
    no: { lines: readonly [string, string]; label: string };
  };
}

/**
 * The word under the year inside the green stamp's inner ring (200-unit box): "CONVENTION" at 12
 * units, a short Chinese, Japanese or Korean word larger, so it still reads.
 */
const OK_WORD: TextFit = { size: 16, units: 7.5 };

/** The box stamp's drawing, 94 units high, and how its two lines fit inside its frame. */
export interface BoxStamp {
  width: number;
  top: SpacedFit;
  bottom: SpacedFit;
}
/** Wide: "NOT ACCEPTED" at 24 units. */
export const NO_STAMP_WIDE: BoxStamp = {
  width: 280,
  top: { size: 32, units: 9, spacing: 1.5, width: 248 },
  bottom: { size: 16, units: 14, spacing: 4, width: 248 },
};
/** Narrower on a phone: "NOT ACCEPTED" at 13 units, as wide as the frame lets it be. */
export const NO_STAMP_PHONE: BoxStamp = {
  width: 150,
  top: { size: 20, units: 9, spacing: 1.5, width: 118 },
  bottom: { size: 11, units: 10, spacing: 3, width: 118 },
};

/**
 * What frame 7's view needs besides its props: its ids (the title, the green stamp's ring and the
 * inks), the stamps' reveal, played once when the green one is first seen, and the font sizes
 * that keep their words inside them.
 */
export function useLicenceDeskView({ stamps }: Pick<LicenceDeskProps, 'stamps'>) {
  const id = useId();
  const { ref: stampRef, reveal } = useFirstView<HTMLDivElement>();
  const [top, bottom] = stamps.no.lines;
  const boxSizes = (stamp: BoxStamp) => ({
    top: fittedSpacedSize(top, stamp.top),
    bottom: fittedSpacedSize(bottom, stamp.bottom),
  });
  return {
    ids: {
      title: `${id}-title`,
      ring: `${id}-ring`,
      okInk: `${id}-ok`,
      noInk: `${id}-no`,
      noInkPhone: `${id}-no-phone`,
    },
    stampRef,
    reveal,
    sizes: {
      okWord: fittedSize(stamps.ok.word, OK_WORD),
      no: boxSizes(NO_STAMP_WIDE),
      noPhone: boxSizes(NO_STAMP_PHONE),
    },
  };
}
