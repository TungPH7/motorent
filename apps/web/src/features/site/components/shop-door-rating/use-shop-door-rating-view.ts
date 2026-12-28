'use client';

import { useId, type CSSProperties } from 'react';
import { useFirstView } from '~/lib/browser/use-first-view';
import { fittedSize, type TextFit } from '~/lib/format/text-fit';
import type { BikeBehindProps } from './use-bike-behind';

/** Frame 8's words and numbers, worked out on the server (use-shop-door-rating). */
export interface ShopDoorRatingProps {
  title: string;
  lead: string;
  /** The shop's reviews on Google; null without their address. */
  reviews: { href: string; label: string } | null;
  /** The neon on the glass, in capitals: the shop's name (empty until it has one), its trade. */
  neon: { name: string; trade: string };
  /** The round decal: its print, and the whole of it as one sentence for screen readers. */
  decal: {
    ratedOn: string;
    brand: string;
    stars: number;
    count: string;
    /** How much of the five stars is filled, 0 to 100. */
    fillPercent: number;
    label: string;
    languageTag: string;
  };
  /** The sign on the door, in capitals: in the page's language, and in Vietnamese. */
  sign: { open: string; openVi: string };
  /** The hero model's cover (/photos/…), behind the glass; null when no model has a photo. */
  bike: BikeBehindProps | null;
}

/** The neon name: this many Latin capitals fit the glass in one line at its full size (1). */
const NEON_NAME: TextFit = { size: 1, units: 15 };
/** A longer name is set smaller down to this, then takes a second line. */
const NEON_NAME_MIN = 0.6;

/** The custom properties the frame's stylesheet reads (shop-door-rating.module.css). */
const NEON_SCALE_PROPERTY = '--neon-scale';
const RATING_FILL_PROPERTY = '--rating-fill';

/**
 * What frame 8's view needs besides its props: the title's id, two reveals, each played once when
 * its object is first seen (the decal's count and stars, the sign's swing), the size that keeps the
 * neon name on the glass, and how far the stars are filled.
 */
export function useShopDoorRatingView({
  neon,
  decal,
}: Pick<ShopDoorRatingProps, 'neon' | 'decal'>) {
  const titleId = useId();
  const { ref: decalRef, reveal: decalReveal } = useFirstView<HTMLDivElement>();
  const { ref: signRef, reveal: signReveal } = useFirstView<HTMLDivElement>();
  const neonScale = Math.max(NEON_NAME_MIN, fittedSize(neon.name, NEON_NAME));
  return {
    titleId,
    decalRef,
    decalReveal,
    signRef,
    signReveal,
    neonStyle: { [NEON_SCALE_PROPERTY]: neonScale } as CSSProperties,
    starsStyle: { [RATING_FILL_PROPERTY]: `${decal.fillPercent}%` } as CSSProperties,
  };
}
