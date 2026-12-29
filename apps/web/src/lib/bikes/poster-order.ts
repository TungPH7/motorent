import type { PublicBikeModel } from '@motorent/contracts/public-site';

/** The posters' colours (poster-tokens.module.css), in the order the bikes take them. */
export const POSTER_PALETTES = ['yellow', 'teal', 'orange'] as const;
export type PosterPalette = (typeof POSTER_PALETTES)[number];

/** The most posters that stand side by side on a wide screen. */
export const POSTERS_PER_ROW = 3;

export interface PosterSlot {
  model: PublicBikeModel;
  palette: PosterPalette;
}

/**
 * The bikes in the order the page shows them, each with its colour: those free today first, in the
 * shop's own order. The colour goes by the shop's order, so a bike keeps it when it is rented and
 * moves back; only next to a poster of the same colour does it take the following one.
 */
export function posterOrder(models: readonly PublicBikeModel[]): PosterSlot[] {
  const inOrder = models.map((model, index) => ({ model, index }));
  const isFree = ({ model }: (typeof inOrder)[number]) =>
    model.availability.status === 'AVAILABLE_TODAY';
  const shown = [...inOrder.filter(isFree), ...inOrder.filter((entry) => !isFree(entry))];
  return shown.reduce<PosterSlot[]>((slots, { model, index }) => {
    const own = paletteAt(index);
    const palette = slots.at(-1)?.palette === own ? paletteAt(index + 1) : own;
    return [...slots, { model, palette }];
  }, []);
}

/** The colour a model has on the bikes page, which its own page keeps. */
export const posterPalette = (models: readonly PublicBikeModel[], slug: string): PosterPalette =>
  posterOrder(models).find(({ model }) => model.slug === slug)?.palette ?? POSTER_PALETTES[0];

function paletteAt(index: number): PosterPalette {
  return POSTER_PALETTES[index % POSTER_PALETTES.length] ?? POSTER_PALETTES[0];
}

/**
 * The posters in rows as even as can be, the fuller rows first: four bikes stand two and two, not
 * three and one.
 */
export function posterRows<T>(posters: readonly T[]): T[][] {
  const count = Math.ceil(posters.length / POSTERS_PER_ROW);
  const rows: T[][] = [];
  let start = 0;
  for (let row = 0; row < count; row += 1) {
    const size = Math.ceil((posters.length - start) / (count - row));
    rows.push(posters.slice(start, start + size));
    start += size;
  }
  return rows;
}
