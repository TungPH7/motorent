import type { Contract } from '@motorent/contracts/contracts';
import { useTranslations } from 'use-intl';
import { Card } from '~/components/ui/card/card';
import { PhotoChecklist } from '../photo-checklist/photo-checklist';
import { ReviewRequest } from '../review-request/review-request';
import styles from './return-card.module.css';
import { useReturnCard } from './use-return-card';

/** The return record (part 3 of the paper), once the bike is back, with its photos. */
export function ReturnCard({ contract }: { contract: Contract }) {
  const t = useTranslations('contracts.page');
  const owners = useTranslations('photos.owners');
  const card = useReturnCard();
  const record = contract.return;
  if (record === null) return null;
  const pickup = card.pickup(record);
  return (
    <Card title={t('returnCard')}>
      <dl className={styles.facts}>
        <div className={styles.fact}>
          <dt>{t('returnedAt')}</dt>
          <dd>{card.at(record.returnedAt)}</dd>
        </div>
        <div className={styles.fact}>
          <dt>{t('returnKm')}</dt>
          <dd>{t('km', { km: record.odometerKm })}</dd>
        </div>
        <div className={styles.fact}>
          <dt>{t('itemsBack')}</dt>
          <dd>
            {card.items(record)} · {card.fuel(record)}
          </dd>
        </div>
        {record.condition !== '' && (
          <div className={styles.fact}>
            <dt>{t('condition')}</dt>
            <dd>{record.condition}</dd>
          </div>
        )}
        {pickup !== null && (
          <div className={styles.fact}>
            <dt>{t('pickupFrom')}</dt>
            <dd>{pickup}</dd>
          </div>
        )}
        <div className={styles.fact}>
          <dt>{t('lateFee')}</dt>
          <dd>
            {t('lateFeeOf', { listed: record.listedLateFeeVnd, paper: record.paperLateFeeVnd })}
          </dd>
        </div>
      </dl>
      <p className={styles.refund}>{card.refund(record)}</p>
      <ReviewRequest contract={contract} />
      <p className={styles.meta}>
        {t('madeBy', { name: record.createdBy.displayName, time: card.at(record.createdAt) })}
      </p>
      <h4 className={styles.photos}>{owners('RETURN')}</h4>
      <PhotoChecklist
        ownerType="RETURN"
        ownerId={contract.id}
        missingKinds={record.missingPhotoKinds}
      />
    </Card>
  );
}
