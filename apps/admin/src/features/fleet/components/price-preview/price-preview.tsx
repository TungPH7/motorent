import type { RatePlan } from '@motorent/contracts/pricing';
import { useTranslations } from 'use-intl';
import styles from './price-preview.module.css';
import { usePricePreview } from './use-price-preview';

/** "Try the prices": totals of sample rentals, worked out with the shared pricing rule. */
export function PricePreview({ plan }: { plan: RatePlan | null }) {
  const t = useTranslations('fleet');
  const tc = useTranslations('common');
  const rows = usePricePreview(plan);
  if (rows === null) return <p className={styles.hint}>{t('previewIncomplete')}</p>;
  return (
    <div className={styles.preview}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">{t('previewDaysHeader')}</th>
            <th scope="col">{t('previewTier')}</th>
            <th scope="col" className={styles.amount}>
              {t('previewTotal')}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.days}>
              <th scope="row">{t('previewDays', { days: row.days })}</th>
              <td>{t(`tiers.${row.tier}`)}</td>
              <td className={styles.amount}>
                <span className={styles.total}>{tc('vnd', { amount: row.totalVnd })}</span>
                {row.capped && <span className={styles.capped}>{t('capped')}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.hint}>{t('previewHint')}</p>
    </div>
  );
}
