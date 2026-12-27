import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { PhotoButton } from '~/components/ui/photo-button/photo-button';
import { PublicPhoto } from '~/components/ui/public-photo/public-photo';
import { useBikeModelIsland } from '../../model/use-bike-model-island';
import styles from './bike-model-island.module.css';

export interface BikeModelIslandProps {
  modelId: string;
  modelName: string;
}

/** The model's island on the home page, with where the site stands the bike on it (owner only). */
export function BikeModelIsland({ modelId, modelName }: BikeModelIslandProps) {
  const t = useTranslations('fleet.island');
  const { island, hide, hiding } = useBikeModelIsland(modelId);
  return (
    <Card title={t('title')}>
      <div className={styles.block}>
        <p className={styles.hint}>{t('hint')}</p>
        {!island && <p className={styles.hint}>{t('empty')}</p>}
        <div className={styles.stage}>
          {island && (
            <PublicPhoto
              photo={island}
              alt={t('alt', { name: modelName })}
              className={styles.image}
            />
          )}
          <span className={styles.bikeFrame} data-testid="island-bike-frame" aria-hidden="true" />
        </div>
        <div className={styles.actions}>
          <PhotoButton
            kind="BIKE_ISLAND"
            ownerType="BIKE_MODEL"
            ownerId={modelId}
            label={t('upload')}
            source="file"
          />
          {island && (
            <Button
              variant="ghost"
              size="sm"
              loading={hiding === island.id}
              onClick={() => hide(island.id)}
            >
              {t('remove')}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
