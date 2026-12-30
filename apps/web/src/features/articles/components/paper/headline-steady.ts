import { steadyFit } from '~/lib/format/steady-fit';
import { TITLE_FACES } from '~/lib/format/title-faces';
import { headlineLength, HEADLINE_LENGTH_FIT } from './headline-length';
import {
  HEADLINE_SPACE_EM,
  HEADLINE_TRACKING_EM,
  type HeadlinePlace,
  type HeadlineSpot,
} from './headline-places';

/** A headline gives up no more of its size than this: a smaller one would show. */
const LEAST = 0.94;

/**
 * The shares of its size a headline is set at on a phone and on a wide sheet, so that it breaks into
 * the same lines before and after the brand face comes; undefined where it does so as drawn.
 */
export function headlineSteady(title: string, { phone, wide }: HeadlinePlace) {
  const length = headlineLength(title);
  const from = length ? HEADLINE_LENGTH_FIT[length] : 1;
  const share = (spots: readonly HeadlineSpot[]) => {
    const fit = steadyFit(title, {
      spots: spots.map(({ isTight, ...spot }) => ({
        ...spot,
        tracking: HEADLINE_TRACKING_EM[length ?? (isTight ? 'tight' : 'usual')],
      })),
      faces: TITLE_FACES,
      wordSpace: HEADLINE_SPACE_EM,
      from,
      least: LEAST,
    });
    return fit === from ? undefined : Number((fit / from).toFixed(3));
  };
  return { phone: share(phone), wide: share(wide) };
}
