'use client';

import { useEffect, useReducer, useRef, type CSSProperties, type ReactNode } from 'react';
import type { AvailabilityTone } from '~/lib/format/availability';

/**
 * How long an island takes to fall away (--duration-island in tokens.css, kept equal by
 * island-section.test.tsx): it leaves the page after that.
 */
export const ISLAND_SWAP_MS = 600;

/** The custom property that gives the bike's box its photo's ratio (island-section.module.css). */
const BIKE_RATIO_PROPERTY = '--island-bike-ratio';

/** A bike on its island, as the server worked it out: paths, words and numbers, ready to show. */
export interface IslandBike {
  slug: string;
  name: string;
  /** "electric scooter · Dragon Bridge", or the kind alone without a landmark. */
  detail: string;
  /** The landmark's name in the page's language; null when the owner chose none. */
  landmark: string | null;
  /** Today's status in words. */
  status: { tone: AvailabilityTone; text: string };
  /** The cover photo (/photos/…), its depth map, and its ratio ("1600 / 1200") when known. */
  photo: { src: string; depthSrc: string | null; ratio: string | null };
  /** The island image (/photos/…); null draws the sky and a cloud instead. */
  island: { src: string } | null;
  /** "01 / 03" in the page's digits, the bike's number set apart. */
  counter: ReactNode;
  /** What a screen reader hears when the bike is chosen ("Honda Lead, 2 of 3"). */
  announcement: string;
}

/** The section's words, in the page's language. */
export interface IslandLabels {
  title: string;
  lead: string;
  leadTouch: string;
  list: string;
  previous: string;
  next: string;
  seeBikes: string;
  seePrices: string;
}

/** At least one bike: the server renders no section without one. */
export type IslandBikes = readonly [IslandBike, ...IslandBike[]];

/**
 * An island on the stage: the one on show; one falling away; or one seen before and now put away
 * (hidden), so that its bike comes back cut out at once. Only the one on show may have a canvas.
 */
export interface StageIsland {
  bike: IslandBike;
  place: 'shown' | 'leaving' | 'away';
  /**
   * How it moves (island-section.module.css): rising in when the guest chose it, falling, put away
   * (hidden); none for the first island, simply there.
   */
  motion: 'enter' | 'leave' | 'away' | undefined;
}

interface Leaving {
  index: number;
  /** The change that sent it away: a later timer must not drop it again. */
  id: number;
}

interface State {
  current: number;
  leaving: readonly Leaving[];
  /** Every island shown so far, in the list's order: they stay on the page, put away. */
  seen: readonly number[];
  /** The guest has changed the bike at least once. */
  moved: boolean;
}

type Action = { type: 'show'; index: number; id: number } | { type: 'landed'; id: number };

const INITIAL: State = { current: 0, leaving: [], seen: [0], moved: false };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'show': {
      if (action.index === state.current) return state;
      return {
        current: action.index,
        // The island chosen again stops falling; the one on show starts.
        leaving: [
          ...state.leaving.filter(({ index }) => index !== action.index && index !== state.current),
          { index: state.current, id: action.id },
        ],
        seen: state.seen.includes(action.index)
          ? state.seen
          : [...state.seen, action.index].sort((a, b) => a - b),
        moved: true,
      };
    }
    case 'landed':
      return { ...state, leaving: state.leaving.filter(({ id }) => id !== action.id) };
  }
}

/**
 * Which bike's island is on show, and the islands still falling away. Choosing another bike (in
 * the list, or with previous and next, which wrap round) makes the island on show fall and the
 * chosen one rise; the fallen one is put away after ISLAND_SWAP_MS, hidden but kept, so its bike
 * is still cut out when it comes back. Only the island on show may bring its bike to life: the
 * others keep their still photo (spec §5.7.1, one canvas).
 */
export function useIslandSection(bikes: IslandBikes) {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const lastId = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending) clearTimeout(timer);
      pending.clear();
    };
  }, []);

  const count = bikes.length;
  const bike = bikes[state.current] ?? bikes[0];

  const select = (index: number) => {
    if (index === state.current) return;
    lastId.current += 1;
    const id = lastId.current;
    dispatch({ type: 'show', index, id });
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      dispatch({ type: 'landed', id });
    }, ISLAND_SWAP_MS);
    timers.current.add(timer);
  };

  // In a fixed order, so no island moves in the page; the one on show is drawn on top (CSS).
  const islands: StageIsland[] = state.seen.flatMap((index): StageIsland[] => {
    const seen = bikes[index];
    if (seen === undefined) return [];
    if (index === state.current) {
      return [{ bike: seen, place: 'shown', motion: state.moved ? 'enter' : undefined }];
    }
    return state.leaving.some((gone) => gone.index === index)
      ? [{ bike: seen, place: 'leaving', motion: 'leave' }]
      : [{ bike: seen, place: 'away', motion: 'away' }];
  });

  return {
    current: state.current,
    bike,
    islands,
    select,
    previous: () => select((state.current - 1 + count) % count),
    next: () => select((state.current + 1) % count),
    /** Empty until the guest changes the bike: the page does not announce its first island. */
    announcement: state.moved ? bike.announcement : '',
  };
}

/** The bike's box takes its cover photo's ratio, so the cut-out is never cropped; else 4:3. */
export function bikeBoxStyle(bike: IslandBike): CSSProperties | undefined {
  if (bike.photo.ratio === null) return undefined;
  return { [BIKE_RATIO_PROPERTY]: bike.photo.ratio } as CSSProperties;
}
