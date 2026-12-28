import { MAP_ZOOM_CHOICES, type MapZoomChoice } from '@motorent/contracts/geo';
import { useSyncedText } from './use-synced-text';
import { preventEnterSubmit } from './prevent-enter-submit';

/** Decimals shown for a coordinate: about a metre. */
const COORDINATE_DECIMALS = 5;
const MAPS_POINT_URL = 'https://www.google.com/maps/search/?api=1&query=';

export interface MapViewArgs {
  lat: number;
  lng: number;
  zoom: number;
  label: string;
  update: (attributes: { label: string }) => void;
}

/** The name of a zoom that is one of the three choices; null for any other number. */
export function zoomChoiceOf(zoom: number): MapZoomChoice | null {
  const entry = Object.entries(MAP_ZOOM_CHOICES).find(([, value]) => value === zoom);
  return entry === undefined ? null : (entry[0] as MapZoomChoice);
}

/** What a map block shows: its label box, the point, and where to see it. */
export function useMapView({ lat, lng, zoom, label, update }: MapViewArgs) {
  return {
    label: useSyncedText(label, (text) => update({ label: text })),
    point: `${lat.toFixed(COORDINATE_DECIMALS)}, ${lng.toFixed(COORDINATE_DECIMALS)}`,
    zoomChoice: zoomChoiceOf(zoom),
    openUrl: `${MAPS_POINT_URL}${lat},${lng}`,
    keepFormFromSubmitting: preventEnterSubmit,
  };
}
