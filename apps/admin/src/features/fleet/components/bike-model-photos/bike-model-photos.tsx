import { useTranslations } from 'use-intl';
import { Badge } from '~/components/ui/badge/badge';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { PhotoButton } from '~/components/ui/photo-button/photo-button';
import { LivingPhotoMaker } from '../living-photo-maker/living-photo-maker';
import { BikeModelPhoto } from './bike-model-photo';
import { PhotoColorSelect } from './photo-color-select';
import styles from './bike-model-photos.module.css';
import { useBikeModelPhotos } from './use-bike-model-photos';

export interface BikeModelPhotosProps {
  modelId: string;
  modelName: string;
}

/** The model's photos for the public site (bucket of public photos), owner only. */
export function BikeModelPhotos({ modelId, modelName }: BikeModelPhotosProps) {
  const t = useTranslations('fleet.photos');
  const tl = useTranslations('fleet.livingPhoto');
  const model = useBikeModelPhotos(modelId);
  return (
    <Card title={t('title')}>
      <p className={styles.hint}>{t('hint')}</p>
      <p className={styles.hint}>{tl('hint')}</p>
      {model.photos.length === 0 && <p className={styles.hint}>{t('empty')}</p>}
      <ul aria-label={t('title')} className={styles.grid}>
        {model.photos.map((photo, index) => {
          const alt = t('alt', { name: modelName, n: index + 1 });
          return (
            <li key={photo.id} className={styles.item} data-hidden={photo.hidden || undefined}>
              <BikeModelPhoto photo={photo} alt={alt} />
              <div className={styles.footer}>
                {photo.id === model.coverId && <Badge tone="good">{t('cover')}</Badge>}
                {photo.hidden ? (
                  <Badge>{t('hidden')}</Badge>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={model.hiding === photo.id}
                    onClick={() => model.hide(photo.id)}
                  >
                    {t('hide')}
                  </Button>
                )}
              </div>
              {/* A hidden photo is not on the site: it needs no colour and no living photo. */}
              {!photo.hidden && <PhotoColorSelect photo={photo} alt={alt} />}
              {!photo.hidden && <LivingPhotoMaker photo={photo} alt={alt} />}
            </li>
          );
        })}
      </ul>
      <PhotoButton kind="BIKE_MODEL" ownerType="BIKE_MODEL" ownerId={modelId} label={t('add')} />
    </Card>
  );
}
