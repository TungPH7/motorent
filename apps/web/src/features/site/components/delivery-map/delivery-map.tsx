import type { GeoPoint } from '@motorent/contracts/geo';
import { useTranslations } from 'next-intl';
import { MapView } from '~/components/map/map-view/map-view';
import { DELIVERY_MAP_ZOOM } from '~/config/map';

export interface DeliveryMapProps {
  point: GeoPoint;
  /** How far delivery is free, by road. */
  freeKm: number;
}

/** The shop on a map, with a note on how far delivery is free. */
export function DeliveryMap({ point, freeKm }: DeliveryMapProps) {
  const t = useTranslations('prices');
  return <MapView center={point} zoom={DELIVERY_MAP_ZOOM} caption={t('deliveryMap', { freeKm })} />;
}
