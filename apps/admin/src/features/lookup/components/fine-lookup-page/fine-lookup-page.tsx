import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { DateTimeField } from '~/components/ui/date-time-field/date-time-field';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { TextField } from '~/components/ui/text-field/text-field';
import styles from './fine-lookup-page.module.css';
import { useFineLookupPage } from './use-fine-lookup-page';

/** ADM-LOOK01: from a plate and a moment, the rental, its guest and its riders (spec §6.3.4). */
export function FineLookupPage() {
  const t = useTranslations('lookup');
  const page = useFineLookupPage();
  const answer = page.answer;
  return (
    <section className={styles.page}>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <form className={styles.form} onSubmit={page.onSubmit} noValidate>
        <TextField
          label={t('plate')}
          value={page.plate}
          onChange={(event) => page.setPlate(event.target.value)}
          error={page.errors.plate}
          autoComplete="off"
        />
        <DateTimeField
          label={t('at')}
          value={page.at}
          onChange={page.setAt}
          error={page.errors.at}
        />
        <Button variant="accent" type="submit" loading={page.isSearching}>
          {t('search')}
        </Button>
      </form>
      {page.errorText !== null && <p role="alert">{page.errorText}</p>}
      {answer !== undefined && answer.vehicles.length === 0 && (
        <p className={styles.muted}>{t('noBike')}</p>
      )}
      {answer !== undefined && answer.vehicles.length > 0 && answer.matches.length === 0 && (
        <p className={styles.muted}>{t('notOut')}</p>
      )}
      <ul className={styles.list}>
        {answer?.matches.map(({ contract, vehicle }) => (
          <li key={contract.id} className={styles.card}>
            <Link to={`/contracts/${contract.id}`} className={styles.link}>
              {t('contract', { number: contract.paperNumber, plate: vehicle.plate })}
            </Link>
            <p className={styles.name}>{contract.customer.fullName}</p>
            <p>
              {t('guest', {
                document: contract.customer.documentNumber ?? t('noDocument'),
                phone: contract.customer.phone,
              })}
            </p>
            <p>
              {t('riders', { names: contract.drivers.map((driver) => driver.fullName).join(', ') })}
            </p>
            <p className={styles.muted}>
              {t('rental', {
                from: page.when(contract.pickupAt),
                to: page.when(contract.return?.returnedAt ?? contract.returnAt),
                staff: contract.createdBy.displayName,
              })}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
