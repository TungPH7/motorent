import { MAP_ZOOM_CHOICES, type MapZoomChoice } from '@motorent/contracts/geo';
import type { KeyboardEvent } from 'react';
import { useSyncedText } from './use-synced-text';

/** Decimals shown for a coordinate: about a metre. */
const COORDINATE_DECIMALS = 5;
const OSM_VIEW_URL = 'https://www.openstreetmap.org/';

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
    openUrl: `${OSM_VIEW_URL}?mlat=${lat}&mlon=${lng}#map=${zoom}/${lat}/${lng}`,
    /** Enter in the box must not save the draft: the editor sits inside the article's form. */
    keepFormFromSubmitting: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') event.preventDefault();
    },
  };
}
