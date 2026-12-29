import type { PublicBikeModel } from '@motorent/contracts/public-site';

type FactKey =
  | 'twistAndGo'
  | 'footGearsNoClutch'
  | 'footGears'
  | 'electric'
  | 'electricPower'
  | 'petrol'
  | 'petrolPower'
  | 'topSpeed'
  | 'storage';

/** The `bikes.facts` translator, or any function with its shape. */
export type FactTranslator = (key: FactKey, values?: Record<string, number>) => string;

type FactModel = Pick<
  PublicBikeModel,
  'type' | 'engineCc' | 'motorWatts' | 'topSpeedKmh' | 'storageLiters'
>;

/**
 * Up to this size a bike with foot gears in Vietnam has an automatic clutch (Wave, Sirius, Future);
 * above it most have a clutch lever, so the page does not promise there is none.
 */
export const NO_CLUTCH_MAX_CC = 125;

function gears({ type, engineCc }: FactModel, t: FactTranslator): string {
  if (type !== 'MANUAL') return t('twistAndGo');
  return engineCc !== null && engineCc <= NO_CLUTCH_MAX_CC
    ? t('footGearsNoClutch')
    : t('footGears');
}

function power({ type, engineCc, motorWatts }: FactModel, t: FactTranslator): string {
  if (type === 'ELECTRIC') {
    return motorWatts === null ? t('electric') : t('electricPower', { watts: motorWatts });
  }
  return engineCc === null ? t('petrol') : t('petrolPower', { cc: engineCc });
}

/**
 * What a rider asks first, each in a few words: how it changes gear, what drives it, how fast it
 * goes and what fits under the seat. A spec the shop has not filled in is left out.
 */
export function bikeFacts(model: FactModel, t: FactTranslator): string[] {
  const { topSpeedKmh, storageLiters } = model;
  return [
    gears(model, t),
    power(model, t),
    ...(topSpeedKmh === null ? [] : [t('topSpeed', { kmh: topSpeedKmh })]),
    ...(storageLiters === null ? [] : [t('storage', { liters: storageLiters })]),
  ];
}
