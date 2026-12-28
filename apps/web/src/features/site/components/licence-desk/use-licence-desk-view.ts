'use client';

import type { LicenseClass } from '@motorent/contracts/fleet';
import { useId } from 'react';
import { useFirstView } from '~/lib/browser/use-first-view';
import { fittedSize, type TextFit } from '~/lib/format/text-fit';

/** A licence class a model may need. */
export type NeededClass = Exclude<LicenseClass, 'NONE'>;

/** Under a permit: which one it is, then whether it is valid here. */
export type PermitCaption = readonly [string, string];

/** Frame 7's words, worked out on the server (use-licence-desk). */
export interface LicenceDeskProps {
  title: string;
  /** One sentence for each class the listed models need, naming them; empty when none does. */
  classes: readonly string[];
  idp: string;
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
 * The word under the year inside the green stamp's inner ring (200-unit box): "CONVENTION" at 11
 * units, a short Chinese, Japanese or Korean word larger, so it still reads.
 */
const OK_WORD: TextFit = { size: 16, units: 7 };
/** The red stamp's two lines inside its frame (280-unit box): "NOT ACCEPTED" at 24 units. */
const NO_TOP: TextFit = { size: 32, units: 9 };
const NO_BOTTOM: TextFit = { size: 16, units: 14 };

/**
 * What frame 7's view needs besides its props: its ids (the title, the green stamp's ring and the
 * two inks), the stamps' reveal, played once when the green one is first seen, and the font sizes
 * that keep their words inside them.
 */
export function useLicenceDeskView({ stamps }: Pick<LicenceDeskProps, 'stamps'>) {
  const id = useId();
  const { ref: stampRef, reveal } = useFirstView<HTMLDivElement>();
  const [top, bottom] = stamps.no.lines;
  return {
    ids: { title: `${id}-title`, ring: `${id}-ring`, okInk: `${id}-ok`, noInk: `${id}-no` },
    stampRef,
    reveal,
    sizes: {
      okWord: fittedSize(stamps.ok.word, OK_WORD),
      noTop: fittedSize(top, NO_TOP),
      noBottom: fittedSize(bottom, NO_BOTTOM),
    },
  };
}
