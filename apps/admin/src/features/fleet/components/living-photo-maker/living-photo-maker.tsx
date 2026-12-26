import type { Photo } from '@motorent/contracts/photos';
import { useTranslations } from 'use-intl';
import { Badge } from '~/components/ui/badge/badge';
import { Button } from '~/components/ui/button/button';
import { LivingPhotoPreview } from '../living-photo-preview/living-photo-preview';
import styles from './living-photo-maker.module.css';
import { useLivingPhotoMakerView } from './use-living-photo-maker';

export interface LivingPhotoMakerProps {
  photo: Photo;
  /** The photo's alt text, for the still image of the preview. */
  alt: string;
}

/** Under a model photo: whether it has a living photo, and making, redoing or previewing it. */
export function LivingPhotoMaker({ photo, alt }: LivingPhotoMakerProps) {
  const t = useTranslations('fleet.livingPhoto');
  const view = useLivingPhotoMakerView(photo);
  return (
    <div className={styles.maker}>
      <Badge tone={view.ready ? 'good' : 'neutral'}>{view.ready ? t('ready') : t('none')}</Badge>
      {view.progress !== null ? (
        <div className={styles.progress}>
          <p role="status" className={styles.step}>
            {view.progress}
          </p>
          {view.state.kind === 'downloading' && <p className={styles.note}>{t('downloadHint')}</p>}
          <Button variant="ghost" size="sm" onClick={view.cancel}>
            {t('cancel')}
          </Button>
        </div>
      ) : (
        <div className={styles.actions}>
          {view.onComputer ? (
            <Button variant="ghost" size="sm" disabled={view.waiting} onClick={view.start}>
              {view.ready ? t('remake') : t('make')}
            </Button>
          ) : (
            <span className={styles.note}>{t('desktopOnly')}</span>
          )}
          {view.ready && (
            <Button variant="ghost" size="sm" onClick={view.openPreview}>
              {t('preview')}
            </Button>
          )}
        </div>
      )}
      {view.error !== null && (
        <p role="alert" className={styles.error}>
          {view.error}
        </p>
      )}
      {view.previewing && (
        <LivingPhotoPreview photo={photo} alt={alt} onClose={view.closePreview} />
      )}
    </div>
  );
}
