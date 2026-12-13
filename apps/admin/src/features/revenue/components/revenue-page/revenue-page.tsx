import { REVENUE_GRANULARITIES, type RevenueGranularity } from '@motorent/contracts/shop-time';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { SelectField } from '~/components/ui/select-field/select-field';
import { TextField } from '~/components/ui/text-field/text-field';
import { useRevenueExport } from '../../model/use-revenue-export';
import { AdjustmentsList } from '../adjustments-list/adjustments-list';
import { RevenueTable } from '../revenue-table/revenue-table';
import styles from './revenue-page.module.css';
import { useRevenuePage } from './use-revenue-page';

/** ADM-REV01: revenue by day, month and year, by bike and staff, with CSV exports (owner). */
export function RevenuePage() {
  const t = useTranslations('revenue');
  const tc = useTranslations('common');
  const page = useRevenuePage();
  const exporter = useRevenueExport(page.range, page.period ?? '');
  const revenue = page.revenue;
  return (
    <section className={styles.page}>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <div className={styles.controls}>
        <SelectField
          label={t('view')}
          value={page.granularity}
          onChange={(event) => {
            const next = REVENUE_GRANULARITIES.find((g) => g === event.target.value);
            if (next !== undefined) page.setGranularity(next satisfies RevenueGranularity);
          }}
        >
          {REVENUE_GRANULARITIES.map((granularity) => (
            <option key={granularity} value={granularity}>
              {t(`views.${granularity}`)}
            </option>
          ))}
        </SelectField>
        {page.granularity === 'DAY' && (
          <TextField
            label={t('month')}
            type="month"
            value={page.period ?? ''}
            onChange={(event) => {
              if (event.target.value !== '') page.setPeriod(event.target.value);
            }}
          />
        )}
        {page.granularity === 'MONTH' && (
          <SelectField
            label={t('year')}
            value={page.period ?? ''}
            onChange={(event) => page.setPeriod(event.target.value)}
          >
            {page.years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </SelectField>
        )}
      </div>
      {page.isLoading && <p role="status">{tc('loading')}</p>}
      {page.errorText !== null && (
        <div role="alert">
          <p>{page.errorText}</p>
          <Button variant="ghost" size="sm" onClick={page.retry}>
            {tc('retry')}
          </Button>
        </div>
      )}
      {revenue !== undefined && (
        <>
          <p className={styles.total}>{t('total', { amount: page.vnd(page.shownTotalVnd) })}</p>
          <p className={styles.muted}>
            {t('deposits', {
              received: page.vnd(revenue.deposits.receivedVnd),
              deducted: page.vnd(revenue.deposits.deductedVnd),
              refunded: page.vnd(revenue.deposits.refundedVnd),
            })}
          </p>
          {page.range !== null && (
            <div className={styles.exports}>
              <Button
                variant="ghost"
                size="sm"
                loading={exporter.busy}
                onClick={exporter.exportPayments}
              >
                {t('exportPayments')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                loading={exporter.busy}
                onClick={exporter.exportAdjustments}
              >
                {t('exportAdjustments')}
              </Button>
            </div>
          )}
          <RevenueTable revenue={revenue} />
          <table className={styles.table} aria-label={t('byVehicle')}>
            <caption className={styles.caption}>{t('byVehicle')}</caption>
            <tbody>
              {revenue.byVehicle.map((entry) => (
                <tr key={entry.vehicle.id}>
                  <th scope="row">{entry.vehicle.plate}</th>
                  <td>{page.vnd(entry.totalVnd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table className={styles.table} aria-label={t('byStaff')}>
            <caption className={styles.caption}>{t('byStaff')}</caption>
            <tbody>
              {revenue.byStaff.map((entry) => (
                <tr key={entry.user.id}>
                  <th scope="row">{entry.user.displayName}</th>
                  <td>{page.vnd(entry.totalVnd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {page.range !== null && <AdjustmentsList range={page.range} />}
    </section>
  );
}
