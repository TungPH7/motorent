import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { SelectField } from '~/components/ui/select-field/select-field';
import type { RevenueRange } from '../../api/revenue-api';
import styles from './adjustments-list.module.css';
import { useAdjustmentsList } from './use-adjustments-list';

/** The owner's list of discounts, surcharges and give-backs, filtered by staff. */
export function AdjustmentsList({ range }: { range: RevenueRange }) {
  const t = useTranslations('revenue');
  const tc = useTranslations('contracts');
  const list = useAdjustmentsList(range);
  return (
    <section aria-labelledby="revenue-adjustments" className={styles.section}>
      <h2 id="revenue-adjustments" className={styles.heading}>
        {t('adjustments')}
      </h2>
      <SelectField
        label={t('adjustmentsStaff')}
        value={list.userId}
        onChange={(event) => list.setUserId(event.target.value)}
      >
        <option value="">{t('anyStaff')}</option>
        {list.staff.map((person) => (
          <option key={person.id} value={person.id}>
            {person.name}
          </option>
        ))}
      </SelectField>
      {!list.isLoading && list.rows.length === 0 && (
        <p className={styles.muted}>{t('noAdjustments')}</p>
      )}
      <ul className={styles.list}>
        {list.rows.map((row) => (
          <li key={`${row.kind}:${row.id}`} className={styles.row}>
            <span className={styles.main}>
              <span className={styles.strong}>
                {t(`kinds.${row.kind}`)} · {tc(`categories.${row.line}`)} ·{' '}
                {list.vnd(row.amountVnd)}
              </span>
              <span>{row.reason}</span>
              <span className={styles.muted}>
                {row.by.displayName} · {list.when(row.at)}
              </span>
            </span>
            <Link to={`/contracts/${row.contract.id}`} className={styles.link}>
              {row.contract.paperNumber}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
