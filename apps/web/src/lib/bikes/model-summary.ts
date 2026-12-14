import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { localeSettings, type Locale } from '~/config/i18n';

type SummaryPart = 'engine' | 'motor' | 'topSpeed' | 'range' | 'storage' | 'seat';
type SummaryKey =
  `summary.${SummaryPart | 'sentence' | 'bare'}` | `types.${PublicBikeModel['type']}`;

/** The `bikes` translator, or any function with its shape. */
export type SummaryTranslator = (
  key: SummaryKey,
  values?: Record<string, string | number>,
) => string;

/** Each known spec as a short phrase, in this order; a missing spec is left out. */
const PARTS: [SummaryPart, (model: PublicBikeModel) => Record<string, number> | null][] = [
  ['engine', (m) => (m.engineCc === null ? null : { cc: m.engineCc })],
  ['motor', (m) => (m.motorWatts === null ? null : { watts: m.motorWatts })],
  ['topSpeed', (m) => (m.topSpeedKmh === null ? null : { kmh: m.topSpeedKmh })],
  ['range', (m) => (m.rangeKm === null ? null : { km: m.rangeKm })],
  ['storage', (m) => (m.storageLiters === null ? null : { liters: m.storageLiters })],
  ['seat', (m) => (m.seatHeightMm === null ? null : { mm: m.seatHeightMm })],
];

/**
 * The sentence a model shows until the CMS has a description (§6.5), built from its specs in
 * the page's language: "Honda Lead — scooter: 125 cc engine, 37 L storage, seat height 760 mm."
 */
export function modelSummary(model: PublicBikeModel, locale: Locale, t: SummaryTranslator): string {
  const details = PARTS.flatMap(([part, values]) => {
    const known = values(model);
    return known ? [t(`summary.${part}`, known)] : [];
  });
  const kind = t(`types.${model.type}`);
  if (details.length === 0) return t('summary.bare', { name: model.name, kind });
  const list = new Intl.ListFormat(localeSettings[locale].languageTag, {
    style: 'short',
    type: 'unit',
  }).format(details);
  return t('summary.sentence', { name: model.name, kind, details: list });
}
