import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { NO_CLUTCH_MAX_CC } from '~/lib/bikes/bike-facts';

/** The specs whose value has its unit in the messages (`bikes.specValues`). */
type SpecKey = 'topSpeed' | 'range' | 'storage' | 'motor' | 'engine' | 'seat' | 'weight';

export interface SpecLine {
  key: SpecKey;
  /** "70 km/h". */
  value: string;
  /** "at most". */
  name: string;
}

/** The most numbers set in giant type; the ones after them stand on plain lines. */
const GIANT_LINES = 4;

/** What a rider asks first comes first. */
const specValues = (model: PublicBikeModel): [SpecKey, number | null][] => [
  ['topSpeed', model.topSpeedKmh],
  ['range', model.rangeKm],
  ['storage', model.storageLiters],
  ['motor', model.motorWatts],
  ['engine', model.engineCc],
  ['seat', model.seatHeightMm],
  ['weight', model.weightKg],
];

/** How the bike rides: which heading and which sentence speak of it. */
type Ride = 'electric' | 'scooter' | 'noClutch' | 'foot';

const HEADING = {
  electric: 'twist',
  scooter: 'twist',
  noClutch: 'noClutch',
  foot: 'foot',
} as const satisfies Record<Ride, string>;

/** Only up to this size do the shop's bikes with foot gears have no clutch lever (bike-facts). */
function rideOf({ type, engineCc }: PublicBikeModel): Ride {
  if (type === 'ELECTRIC') return 'electric';
  if (type === 'SCOOTER') return 'scooter';
  return engineCc !== null && engineCc <= NO_CLUTCH_MAX_CC ? 'noClutch' : 'foot';
}

/** The words about the ride, the licence it needs, and every number the shop has filled in. */
export function useSpecNumbers(model: PublicBikeModel) {
  const t = useTranslations('bikes');
  const ride = rideOf(model);
  const lines = specValues(model).flatMap(([key, value]): SpecLine[] => {
    if (value === null) return [];
    const isTank = key === 'range' && model.type !== 'ELECTRIC';
    return [
      {
        key,
        value: t(`specValues.${key}`, { value }),
        name: t(`ride.numbers.${isTank ? 'rangePetrol' : key}`),
      },
    ];
  });
  return {
    title: t(`ride.heading.${HEADING[ride]}`),
    // A bike of class NONE gets no word about a licence: the site never says one is not needed.
    about: t('ride.about', { kind: ride, licenceClass: model.licenseClass }),
    giants: lines.slice(0, GIANT_LINES),
    rest: lines.slice(GIANT_LINES),
  };
}
