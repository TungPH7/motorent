import type { BikeColor } from '@motorent/contracts/bike-colors';
import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { availabilityView, type AvailabilityKey } from '~/lib/format/availability';
import { returnDay } from '~/lib/format/return-day';
import type { MaskBox } from '~/lib/photos/mask-box';
import { modelPhotos, type ModelPhoto } from '~/lib/photos/model-photos';
import { posterMark, posterStatus, type PosterContext, type PosterMark } from './poster-mark';
import { shortName } from './short-name';
import { unitOrder, type ListedUnit } from './unit-order';
import { unitPhoto } from './unit-photo';

/** Everything the site shows of one bike of a model, already in the page's language. */
export interface UnitView {
  /** The plate: no two bikes of the shop share one. */
  key: string;
  color: BikeColor | null;
  /** The colour's name standing alone, "Red"; null for a bike whose colour nobody has set. */
  colorName: string | null;
  year: string | null;
  /** "Red, 2025", "Red", "2025" or the model's name. */
  title: string;
  /** The bike and its status, "Red, 2025. Free today". */
  line: string;
  /** All a screen reader says of it in a list: "Red, 2025, 43T1-000.01, free today". */
  label: string;
  /** As stored, "43T1-000.01". */
  plate: string;
  /** The plate as it is on the bike, ["43-T1", "000.01"]; null for a plate of any other shape. */
  plateLines: [string, string] | null;
  /** "Free today", "Back today", "Rented out", "In maintenance". */
  status: string;
  /** The same with the day it is back, for a row with no calendar: "Back 3 Jan". */
  shortStatus: string;
  /** The bike cannot be rented today. */
  gone: boolean;
  /** Null for a bike that is free today, and for an overdue one: nobody knows when it is back. */
  mark: PosterMark | null;
  /** Of the bike's own colour, or one that serves every colour; null without either. */
  photo: ModelPhoto | null;
  /** Where the bike stands in `photo`; null when not known. */
  box: MaskBox | null;
  /** The button: "Ask for the red Evo", "Ask about the white Evo from 3 January". */
  ask: string;
  /** The chat text, with colour, year and plate. */
  message: string;
}

/** A model as `unitViews` reads it; every `PublicBikeModel` is one. */
export type ModelWithUnits = Pick<PublicBikeModel, 'name' | 'photos'> & {
  units: readonly ListedUnit[];
};

/**
 * A two-line motorbike plate: the province's two digits, a series of one or two letters and a
 * digit, then five digits: "43T1-000.01", "43TT1-000.01". Đ is a letter of the electric bikes'
 * series, "43MĐ1-000.01".
 */
const TWO_LINE_PLATE = /^(\d{2})([A-ZĐ]{1,2}\d)-(\d{3}\.\d{2})$/;

function plateLines(plate: string): [string, string] | null {
  const [, province, series, number] = TWO_LINE_PLATE.exec(plate) ?? [];
  return province && series && number ? [`${province}-${series}`, number] : null;
}

/** What the messages' `select` reads for a colour or a year that is not known. */
const UNKNOWN = 'none';

/** What the button adds to tell a bike from others of its colour (`detail` in the messages). */
type AskDetail = 'none' | 'year' | 'yearAndPlate' | 'plate';

/** The year among bikes of one colour, the plate too when the year does not tell them apart. */
function askDetail(unit: ListedUnit, units: readonly ListedUnit[]): AskDetail {
  const alike = units.filter(({ color }) => color === unit.color);
  if (alike.length < 2) return 'none';
  if (unit.modelYear === null) return 'plate';
  const sameYear = alike.filter(({ modelYear }) => modelYear === unit.modelYear);
  return sameYear.length > 1 ? 'yearAndPlate' : 'year';
}

/** Which sentence asks for a bike: an overdue one and one in maintenance have no day to ask for. */
const REQUEST = {
  availableToday: 'free',
  backOn: 'backOn',
  backToday: 'backToday',
  rentedOut: 'noDay',
  maintenance: 'noDay',
} as const satisfies Record<AvailabilityKey, string>;

function unitView(
  unit: ListedUnit,
  model: ModelWithUnits,
  photos: readonly ModelPhoto[],
  context: PosterContext,
): UnitView {
  const { locale, now, boxes, t } = context;
  const { availability, color, plate } = unit;
  const gone = availability.status !== 'AVAILABLE_TODAY';
  const { key } = availabilityView(availability, locale, now);
  const photo = unitPhoto(photos, color);
  const year = unit.modelYear === null ? null : String(unit.modelYear);
  const back = returnDay(availability, locale, now);
  const colorName = color === null ? null : t(`colors.alone.${color}`);
  const words = {
    color: color ?? UNKNOWN,
    paint: color === null ? '' : t(`colors.withBike.${color}`),
    year: year ?? UNKNOWN,
    plate,
    date: back?.date ?? '',
  };
  // With one bike there is nothing to choose: its button names the model alone (BikePaintOne).
  const only = model.units.length === 1;
  const title = t('units.title', {
    color: words.color,
    paint: colorName ?? '',
    year: words.year,
    model: model.name,
  });
  const status = gone ? posterStatus(availability, context) : t('units.free');
  return {
    key: plate,
    color,
    colorName,
    year,
    title,
    line: t('units.line', { title, status }),
    label: t('units.label', { title, plate, status: key, date: words.date }),
    plate,
    plateLines: plateLines(plate),
    status,
    shortStatus: key === 'backOn' && back ? t('pick.back', { date: back.shortDate }) : status,
    gone,
    mark: posterMark(availability, context),
    photo,
    box: photo === null ? null : (boxes[photo.src] ?? null),
    ask: t(`units.ask.${REQUEST[key]}`, {
      ...words,
      color: only ? UNKNOWN : words.color,
      detail: askDetail(unit, model.units),
      model: shortName(model.name),
    }),
    message: t(`units.message.${REQUEST[key]}`, { ...words, model: model.name }),
  };
}

/** The button of a model whose bikes the api does not list: no colour, no plate. */
export function modelAsk(
  { name, availability }: Pick<PublicBikeModel, 'name' | 'availability'>,
  { locale, now, t }: Pick<PosterContext, 'locale' | 'now' | 't'>,
): string {
  const { key } = availabilityView(availability, locale, now);
  return t(`units.ask.${REQUEST[key]}`, {
    color: UNKNOWN,
    paint: '',
    year: UNKNOWN,
    plate: '',
    date: returnDay(availability, locale, now)?.date ?? '',
    detail: 'none',
    model: shortName(name),
  });
}

/** The chat text of each bike's button, by its plate. */
export const unitMessages = (
  model: ModelWithUnits,
  context: PosterContext,
): Record<string, string> =>
  Object.fromEntries(unitViews(model, context).map(({ plate, message }) => [plate, message]));

/** Each bike of a model in the order the site shows them; empty when the api lists none. */
export function unitViews(model: ModelWithUnits, context: PosterContext): UnitView[] {
  const photos = modelPhotos(model);
  return unitOrder(model.units).map((unit) => unitView(unit, model, photos, context));
}
