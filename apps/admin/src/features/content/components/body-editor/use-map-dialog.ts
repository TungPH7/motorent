import { MAP_ZOOM_CHOICES, type MapZoomChoice } from '@motorent/contracts/geo';
import { useState, type KeyboardEvent } from 'react';
import { parseCoordinates } from '~/lib/geo/parse-coordinates';

export interface MapChoice {
  lat: number;
  lng: number;
  zoom: number;
  label: string;
}

/** The zoom a new map starts with. */
export const DEFAULT_MAP_ZOOM_CHOICE: MapZoomChoice = 'AREA';

/** The three zoom choices, in the order the dialog shows them. */
export const MAP_ZOOM_CHOICE_NAMES = Object.keys(MAP_ZOOM_CHOICES) as MapZoomChoice[];

/** The point, label and zoom typed for a map; text that holds no point is refused. */
export function useMapDialog(onApply: (map: MapChoice) => void) {
  const [point, setPoint] = useState('');
  const [label, setLabel] = useState('');
  const [zoom, setZoom] = useState<MapZoomChoice>(DEFAULT_MAP_ZOOM_CHOICE);
  const [badPoint, setBadPoint] = useState(false);

  const apply = () => {
    const parsed = parseCoordinates(point);
    if (parsed === null) {
      setBadPoint(true);
      return;
    }
    onApply({ ...parsed, zoom: MAP_ZOOM_CHOICES[zoom], label: label.trim() });
  };

  return {
    point,
    label,
    zoom,
    badPoint,
    changePoint: (value: string) => {
      setPoint(value);
      setBadPoint(false);
    },
    changeLabel: setLabel,
    changeZoom: setZoom,
    apply,
    /** Enter inserts the map; it must not save the article's draft (the form around the editor). */
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      apply();
    },
  };
}
