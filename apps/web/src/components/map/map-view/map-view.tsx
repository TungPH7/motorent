import { useLocale, useTranslations } from 'next-intl';
import { defaultLocale, isLocale } from '~/config/i18n';
import { MapFigure, type MapFigureProps } from './map-figure';
import styles from './map-view.module.css';

export type MapViewProps = Omit<MapFigureProps, 'locale' | 'labels' | 'styles'>;

/** A map of a place (MapFigure), its words in the page's language. */
export function MapView(props: MapViewProps) {
  const t = useTranslations('map');
  const locale = useLocale();
  return (
    <MapFigure
      {...props}
      locale={isLocale(locale) ? locale : defaultLocale}
      labels={{ open: t('open'), frame: t('frame') }}
      styles={styles}
    />
  );
}
