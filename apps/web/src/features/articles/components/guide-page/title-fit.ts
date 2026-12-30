import { letterUnits } from '~/lib/format/ring-text';
import { steadyFit } from '~/lib/format/steady-fit';
import { heavyTextEm } from '~/lib/format/text-fit';
import { HEADLINE_SPACE_EM, HEADLINE_TRACKING_EM } from '../paper/headline-places';

/** The length of the drawn title ("Hai Van Pass, the easy way"), in Latin letters. */
const DRAWN_UNITS = 30;

/** The title's drawn sizes (guide-tokens.module.css) in the columns it stands in, in pixels: a phone's,
 * then the wide sheet's. Size and column grow together on phones up to 30rem and on wide sheets from
 * 64rem, so one place stands for those widths; between them the size shrinks back while the column
 * grows. The test compares them with the tokens. */
export const PLACES = {
  cover: [
    { size: 58, column: 322 },
    { size: 148, column: 1200 },
  ],
  plain: [
    { size: 74, column: 322 },
    { size: 212, column: 1200 },
  ],
};

/** How wide a line runs in the faces that stand in for the brand one, as shares of its own width:
 * measured on the titles in Segoe UI, Arial and Roboto, nine lines in ten lie between these. The
 * title moves the whole page, so it keeps more room than the faces of a headline ask for. */
const FACES = [0.955, 1.025].map((stretch) => ({ textEm: heavyTextEm, stretch }));
/** How far down a size is looked for. */
const LEAST = 0.88;

/**
 * The share of its drawn size a guide's title is set at; undefined at that size. A letter takes room
 * both ways, so a title twice as long at the root of a half fills the same part of the page: the
 * first words of the guide stay in sight. Where a line then has only a hair of room, the title is a
 * little smaller again: the face that stands in while the brand face loads would break it elsewhere,
 * and the whole page would move by a line of it.
 */
export function titleFit(title: string, hasCover: boolean): number | undefined {
  const places = PLACES[hasCover ? 'cover' : 'plain'];
  const fit = steadyFit(title, {
    spots: places.map((place) => ({ ...place, tracking: HEADLINE_TRACKING_EM.usual })),
    faces: FACES,
    wordSpace: HEADLINE_SPACE_EM,
    from: Math.min(1, Math.sqrt(DRAWN_UNITS / letterUnits(title))),
    least: LEAST,
  });
  return fit === 1 ? undefined : Number(fit.toFixed(3));
}
