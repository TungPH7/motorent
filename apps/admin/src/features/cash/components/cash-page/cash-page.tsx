import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { SelectField } from '~/components/ui/select-field/select-field';
import { ClosingForm } from '../closing-form/closing-form';
import { ClosingsList } from '../closings-list/closings-list';
import styles from './cash-page.module.css';
import { useCashPage } from './use-cash-page';

/** ADM-CASH01: count the drawer, hand it in; the owner confirms (spec §6.3.4). */
export function CashPage() {
  const t = useTranslations('cash');
  const tc = useTranslations('common');
  const page = useCashPage();
  const figures = page.period?.figures;
  return (
    <section className={styles.page}>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      {page.isOwner && page.people.length > 0 && (
        <SelectField
          label={t('whose')}
          value={page.whose}
          onChange={(event) => page.setWhose(event.target.value)}
        >
          {page.people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </SelectField>
      )}
      {page.isLoading && <p role="status">{tc('loading')}</p>}
      {page.errorText !== null && (
        <div role="alert">
          <p>{page.errorText}</p>
          <Button variant="ghost" size="sm" onClick={page.retry}>
            {tc('retry')}
          </Button>
        </div>
      )}
      {page.period !== undefined && figures !== undefined && (
        <section aria-labelledby="cash-drawer" className={styles.card}>
          <h2 id="cash-drawer" className={styles.heading}>
            {page.userId === undefined
              ? t('drawer')
              : t('drawerOf', { name: page.period.user.displayName })}
          </h2>
          <p className={styles.muted}>
            {page.period.from === null
              ? t('sinceStart')
              : t('since', { when: page.when(page.period.from) })}
          </p>
          <dl className={styles.figures}>
            <dt>{t('cashPayments')}</dt>
            <dd>{page.vnd(figures.cashPaymentsVnd)}</dd>
            <dt>{t('depositsReceived')}</dt>
            <dd>{page.vnd(figures.depositsReceivedVnd)}</dd>
            <dt>{t('depositsRefunded')}</dt>
            <dd>{page.vnd(figures.depositsRefundedVnd)}</dd>
            <dt className={styles.strong}>{t('expected')}</dt>
            <dd className={styles.strong}>{page.vnd(figures.expectedVnd)}</dd>
          </dl>
          {figures.foreignCash.length > 0 && (
            <ul className={styles.foreign} aria-label={t('foreignTitle')}>
              {figures.foreignCash.map((cash) => (
                <li key={cash.currency}>{page.foreign(cash)}</li>
              ))}
            </ul>
          )}
          <ClosingForm key={page.whose} period={page.period} userId={page.userId} />
        </section>
      )}
      {page.held !== undefined && (
        <p className={styles.muted}>
          {t('depositsHeld', {
            cash: page.vnd(page.held.cashVnd),
            transfer: page.vnd(page.held.transferVnd),
          })}
        </p>
      )}
      <section aria-labelledby="cash-closings" className={styles.section}>
        <h2 id="cash-closings" className={styles.heading}>
          {t('closings')}
        </h2>
        <ClosingsList isOwner={page.isOwner} />
      </section>
    </section>
  );
}
