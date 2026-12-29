import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { useLocale, useTranslations } from 'next-intl';
import { wordmarkUnits } from '~/components/layout/shop-wordmark/wordmark-units';
import { defaultLocale, isLocale, localeSettings } from '~/config/i18n';
import { PLAN_KEYS, planPrice } from '~/lib/bikes/plans';
import { posterOrder, type PosterPalette } from '~/lib/bikes/poster-order';
import { shortName } from '~/lib/bikes/short-name';
import { formatVnd, formatVndNumber } from '~/lib/format/money';
import { letterUnits } from '~/lib/format/ring-text';
import type { BoardTilesProps } from './board-tiles';

/** Bikes side by side on a phone's board; the others take another board. */
export const BIKES_PER_BOARD = 3;
/** A name on a phone's board breaks in two from this many letters. */
const NAME_ONE_LINE_UNITS = 7;
const NOT_OFFERED = '—';

/** As letterUnits, but in lower case, beside which a Chinese, Japanese or Korean letter is two wide. */
const labelUnits = (label: string) => 2 * letterUnits(label) - [...label].length;

export interface BoardColumn {
  key: string;
  label: string;
}

export interface BoardBike {
  slug: string;
  fullName: string;
  /** "VinFast"; empty for a name of one word. */
  brand: string;
  name: string;
  /** How wide the name runs, in letters. */
  nameUnits: number;
  palette: PosterPalette;
  /** One for each column. */
  cells: BoardTilesProps[];
}

/** A phone's board: some of the bikes, side by side. */
export interface BoardPart {
  /** Its name for a screen reader, which says the bikes when they take more than one board. */
  caption: string;
  bikes: BoardBike[];
}

/** The price list's columns and its bikes, in the order and the colours of the sign above. */
export function useBoardView(models: readonly PublicBikeModel[]) {
  const locale = useLocale();
  const t = useTranslations('prices');
  const tBikes = useTranslations('bikes');
  const price = (vnd: number, none: BoardTilesProps): BoardTilesProps =>
    vnd > 0 ? { text: formatVndNumber(vnd), spoken: formatVnd(vnd) } : none;
  const notOffered = { text: NOT_OFFERED, spoken: t('notOffered') };
  const noDeposit = { text: tBikes('depositNone'), spoken: tBikes('depositNone'), word: true };

  const columns: BoardColumn[] = [
    ...PLAN_KEYS.map((plan) => ({ key: plan, label: t(`list.${plan}`) })),
    { key: 'deposit', label: tBikes('deposit') },
  ];
  const bikes = posterOrder(models).map(({ model, palette }): BoardBike => {
    const name = shortName(model.name);
    return {
      slug: model.slug,
      fullName: model.name,
      brand: model.name.trim().slice(0, -name.length).trim(),
      name,
      nameUnits: wordmarkUnits(name, NAME_ONE_LINE_UNITS),
      palette,
      cells: [
        ...PLAN_KEYS.map((plan) => price(planPrice(model, plan), notOffered)),
        price(model.depositVnd, noDeposit),
      ],
    };
  });
  const figures = bikes.flatMap(({ cells }) => cells.filter(({ word }) => !word));
  const list = new Intl.ListFormat(
    localeSettings[isLocale(locale) ? locale : defaultLocale].languageTag,
    { type: 'conjunction' },
  );
  const caption = t('caption');
  const boards = Array.from(
    { length: Math.ceil(bikes.length / BIKES_PER_BOARD) },
    (_, index): BoardPart => {
      const shown = bikes.slice(index * BIKES_PER_BOARD, (index + 1) * BIKES_PER_BOARD);
      const names = list.format(shown.map(({ fullName }) => fullName));
      return {
        caption: shown.length < bikes.length ? t('boardCaption', { bikes: names }) : caption,
        bikes: shown,
      };
    },
  );
  return {
    caption,
    columns,
    bikes,
    boards,
    /** The longest price and the longest label, for the type to fit the columns. */
    longestPrice: Math.max(...figures.map(({ text }) => text.length)),
    labelUnits: Math.max(...columns.map(({ label }) => labelUnits(label))),
  };
}
