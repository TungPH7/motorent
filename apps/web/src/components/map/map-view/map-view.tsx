import { useTranslations } from 'next-intl';
import { MapFigure, type MapFigureProps } from './map-figure';
import styles from './map-view.module.css';

export type MapViewProps = Omit<MapFigureProps, 'labels' | 'styles'>;

/** A map of a place (MapFigure), its links in the page's language. */
export function MapView(props: MapViewProps) {
  const t = useTranslations('map');
  return (
    <MapFigure
      {...props}
      labels={{ open: t('open'), attribution: t('attribution') }}
      styles={styles}
    />
  );
}
