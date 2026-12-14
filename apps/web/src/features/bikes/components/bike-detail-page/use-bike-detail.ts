import type { PublicBikeModel } from '@motorent/contracts/public-site';

export type SpecKey = 'engine' | 'motor' | 'topSpeed' | 'range' | 'storage' | 'seat' | 'weight';

/** The specs the owner entered, in reading order; unknown ones are left out. */
export function knownSpecs(model: PublicBikeModel): { key: SpecKey; value: number }[] {
  const specs: { key: SpecKey; value: number | null }[] = [
    { key: 'engine', value: model.engineCc },
    { key: 'motor', value: model.motorWatts },
    { key: 'topSpeed', value: model.topSpeedKmh },
    { key: 'range', value: model.rangeKm },
    { key: 'storage', value: model.storageLiters },
    { key: 'seat', value: model.seatHeightMm },
    { key: 'weight', value: model.weightKg },
  ];
  return specs.flatMap(({ key, value }) => (value === null ? [] : [{ key, value }]));
}
