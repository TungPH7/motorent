import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { posterPalette, type PosterPalette } from '~/lib/bikes/poster-order';
import { articleCover, type ArticlePhoto } from '~/lib/photos/article-photos';
import type { MaskBox } from '~/lib/photos/mask-box';
import { modelPhotos, type ModelPhoto } from '~/lib/photos/model-photos';

/** The picture on a letter's stamp. */
export type LetterStamp =
  | {
      kind: 'bike';
      photo: ModelPhoto;
      /** Where the bike stands in its photo (lib/photos/bike-box). */
      box: MaskBox | null;
      /** The colour behind it, as on the bike's poster. */
      palette: PosterPalette;
    }
  | { kind: 'guide'; photo: ArticlePhoto };

export interface LetterStampsInput {
  models: readonly PublicBikeModel[];
  boxes: Readonly<Record<string, MaskBox | null>>;
  /** The guides of the page's language, the newest first. */
  guides: readonly PublicArticleEntry[];
}

/** The round of pictures as drawn: which bike or which guide has each place. */
const ROUND = [
  { kind: 'bike', place: 0 },
  { kind: 'bike', place: 1 },
  { kind: 'guide', place: 0 },
  { kind: 'bike', place: 2 },
  { kind: 'guide', place: 1 },
] as const;

/**
 * The pictures the letters' stamps take in turn: the shop's own bikes and the covers of its guides.
 * With fewer of them the round is shorter; it is empty without any.
 */
export function letterStamps({ models, boxes, guides }: LetterStampsInput): LetterStamp[] {
  const pictures: Record<LetterStamp['kind'], LetterStamp[]> = {
    bike: models.flatMap((model) => {
      const [photo] = modelPhotos(model);
      const palette = posterPalette(models, model.slug);
      return photo ? [{ kind: 'bike', photo, box: boxes[photo.src] ?? null, palette }] : [];
    }),
    guide: guides.flatMap(({ cover }) => {
      const photo = articleCover(cover);
      return photo ? [{ kind: 'guide', photo }] : [];
    }),
  };
  return ROUND.flatMap(({ kind, place }) => pictures[kind][place] ?? []);
}
