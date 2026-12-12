import type { Contract } from '@motorent/contracts/contracts';
import { useTranslations } from 'use-intl';
import { Card } from '~/components/ui/card/card';
import { PhotoChecklist } from '../photo-checklist/photo-checklist';
import styles from './addenda-card.module.css';
import { useAddendaCard } from './use-addenda-card';

/**
 * The addenda of a rental (part 5 of the paper), in the order they were written: each extension with
 * its photo of the guest's message, each swap with the photos of both bikes.
 */
export function AddendaCard({ contract }: { contract: Contract }) {
  const t = useTranslations('contracts.page');
  const owners = useTranslations('photos.owners');
  const card = useAddendaCard(contract);
  if (card.addenda.length === 0) return null;
  return (
    <Card title={t('addendaCard')}>
      <ol className={styles.addenda}>
        {card.addenda.map((addendum) =>
          addendum.kind === 'EXTENSION' ? (
            <li key={addendum.extension.id} className={styles.addendum}>
              <p className={styles.title}>
                {t('extensionOf', {
                  from: card.at(addendum.extension.previousReturnAt),
                  to: card.at(addendum.extension.newReturnAt),
                })}
              </p>
              <p className={styles.line}>
                {t('extraOf', {
                  listed: addendum.extension.listedExtraVnd,
                  paper: addendum.extension.paperExtraVnd,
                })}
              </p>
              {addendum.extension.note !== '' && (
                <p className={styles.line}>{addendum.extension.note}</p>
              )}
              <p className={styles.meta}>
                {t('madeBy', {
                  name: addendum.extension.createdBy.displayName,
                  time: card.at(addendum.extension.createdAt),
                })}
              </p>
              <h4 className={styles.photos}>{owners('EXTENSION')}</h4>
              <PhotoChecklist
                ownerType="EXTENSION"
                ownerId={addendum.extension.id}
                missingKinds={[]}
              />
            </li>
          ) : (
            <li key={addendum.swap.id} className={styles.addendum}>
              <p className={styles.title}>
                {t('swapOf', {
                  from: addendum.swap.fromVehicle.plate,
                  to: addendum.swap.toVehicle.plate,
                })}
              </p>
              <p className={styles.line}>
                {t('swapAt', { time: card.at(addendum.swap.swappedAt) })}
              </p>
              <p className={styles.line}>
                {t('swapOld', {
                  km: addendum.swap.fromOdometerKm,
                  fuel: card.fuel(addendum.swap.fromFuelPercent),
                })}
              </p>
              <p className={styles.line}>
                {t('swapNew', {
                  km: addendum.swap.toOdometerKm,
                  fuel: card.fuel(addendum.swap.toFuelPercent),
                })}
              </p>
              <p className={styles.line}>{t('swapReason', { reason: addendum.swap.reason })}</p>
              <p className={styles.meta}>
                {t('madeBy', {
                  name: addendum.swap.createdBy.displayName,
                  time: card.at(addendum.swap.createdAt),
                })}
              </p>
              <h4 className={styles.photos}>{owners('SWAP_OLD')}</h4>
              <PhotoChecklist
                ownerType="SWAP_OLD"
                ownerId={addendum.swap.id}
                missingKinds={addendum.swap.missingOldPhotoKinds}
              />
              <h4 className={styles.photos}>{owners('SWAP_NEW')}</h4>
              <PhotoChecklist
                ownerType="SWAP_NEW"
                ownerId={addendum.swap.id}
                missingKinds={addendum.swap.missingNewPhotoKinds}
              />
            </li>
          ),
        )}
      </ol>
    </Card>
  );
}
