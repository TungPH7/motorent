import { useLocale, useTranslations } from 'next-intl';
import { defaultLocale, isLocale } from '~/config/i18n';
import { MapFigure, type MapFigureProps, type MapFigureStyles } from './map-figure';
import styles from './map-view.module.css';

export interface MapViewProps extends Omit<MapFigureProps, 'locale' | 'labels' | 'styles'> {
  /** The parts a page dresses in its own way, in place of the usual ones. */
  dress?: MapFigureStyles;
}

/** A map of a place (MapFigure), its words in the page's language. */
export function MapView({ dress, ...props }: MapViewProps) {
  const t = useTranslations('map');
  const locale = useLocale();
  return (
    <MapFigure
      {...props}
      locale={isLocale(locale) ? locale : defaultLocale}
      labels={{ open: t('open'), frame: t('frame') }}
      styles={dress ? { ...styles, ...dress } : styles}
    />
  );
}
