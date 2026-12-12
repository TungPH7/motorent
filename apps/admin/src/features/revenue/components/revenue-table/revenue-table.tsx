import type { RevenueResponse } from '@motorent/contracts/revenue';
import { useTranslations } from 'use-intl';
import styles from './revenue-table.module.css';
import { useRevenueTable } from './use-revenue-table';

/** Revenue of each day, month or year: the total, then by cash, transfer and deposit kept. */
export function RevenueTable({ revenue }: { revenue: RevenueResponse }) {
  const t = useTranslations('revenue');
  const table = useRevenueTable(revenue);
  return (
    <div className={styles.scroll}>
      <table className={styles.table} aria-label={t('byPeriod')}>
        <thead>
          <tr>
            <th scope="col">{t(`periodColumn.${revenue.granularity}`)}</th>
            <th scope="col">{t('columns.total')}</th>
            <th scope="col">{t('columns.cash')}</th>
            <th scope="col">{t('columns.transfer')}</th>
            <th scope="col">{t('columns.deposit')}</th>
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.period}>
              <th scope="row">{row.label}</th>
              <td className={styles.strong}>{row.total}</td>
              <td>{row.cash}</td>
              <td>{row.transfer}</td>
              <td>{row.deposit}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
