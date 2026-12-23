import type { GeoPoint } from '@motorent/contracts/geo';
import { useTranslations } from 'next-intl';
import { MapView } from '~/components/map/map-view/map-view';
import { zoomForRadius } from '~/lib/map/tile-layout';

export interface DeliveryMapProps {
  point: GeoPoint;
  freeDistanceMeters: number;
  /** The same distance in km, for the caption. */
  freeKm: number;
}

/** The shop on a map with a circle for the free delivery zone. */
export function DeliveryMap({ point, freeDistanceMeters, freeKm }: DeliveryMapProps) {
  const t = useTranslations('prices');
  return (
    <MapView
      center={point}
      zoom={zoomForRadius(point.lat, freeDistanceMeters)}
      circleMeters={freeDistanceMeters}
      caption={t('deliveryMap', { freeKm })}
    />
  );
}
