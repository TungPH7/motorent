import { CONTRACT_LIST_LIMIT } from '@motorent/contracts/contracts';
import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Badge } from '~/components/ui/badge/badge';
import { Button } from '~/components/ui/button/button';
import { ButtonLink } from '~/components/ui/button/button-link';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { ContractFilters } from '../contract-filters/contract-filters';
import styles from './contracts-page.module.css';
import { useContractsPage } from './use-contracts-page';

/** ADM-RENT01: bikes out with guests, returned ones, and the lookup of who rented what (§6.10). */
export function ContractsPage() {
  const t = useTranslations('contracts');
  const tc = useTranslations('common');
  const page = useContractsPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        actions={
          <ButtonLink variant="accent" to="/contracts/new">
            <Plus aria-hidden="true" className={styles.icon} />
            {t('create')}
          </ButtonLink>
        }
      />
      <nav aria-label={t('tabsLabel')} className={styles.tabs}>
        {page.tabs.map(({ tab, href }) => (
          <Link
            key={tab}
            to={href}
            className={styles.tab}
            aria-current={tab === page.tab ? 'page' : undefined}
          >
            {t(`tabs.${tab}`)}
          </Link>
        ))}
      </nav>
      <ContractFilters
        key={page.lookupKey}
        current={page.lookup}
        staffOptions={page.isOwner ? page.staffOptions : null}
        vehicleOptions={page.vehicleOptions}
        onApply={page.applyLookup}
        clearHref={page.hasLookup ? page.clearHref : null}
      />
      {page.filter && (
        <p className={styles.filter}>
          <span>{page.filter.text}</span>
          <Link to={page.filter.clearHref} className={styles.clear}>
            {t('allCustomers')}
          </Link>
        </p>
      )}
      {page.isLoading && <p role="status">{tc('loading')}</p>}
      {page.errorText !== null && (
        <div role="alert" className={styles.error}>
          <p>{page.errorText}</p>
          <Button variant="ghost" size="sm" onClick={page.retry}>
            {tc('retry')}
          </Button>
        </div>
      )}
      {page.truncated && (
        <p className={styles.filter}>
          {t('truncated', { limit: CONTRACT_LIST_LIMIT, order: page.truncatedOrder })}
        </p>
      )}
      {page.contracts?.length === 0 && (
        <p>{page.tab === 'RETURNED' ? t('emptyReturned') : t('empty')}</p>
      )}
      <ul className={styles.list}>
        {page.contracts?.map((contract) => {
          const missing = contract.missingPhotoKinds.length;
          return (
            <li key={contract.id}>
              <Link to={`/contracts/${contract.id}`} className={styles.card}>
                <span className={styles.name}>{contract.customer.fullName}</span>
                <span className={styles.vehicle}>
                  {contract.vehicle.plate} · {contract.vehicle.bikeModelName}
                </span>
                <span className={styles.when}>{page.timeRange(contract)}</span>
                <span className={styles.number}>
                  {t('number', { number: contract.paperNumber })}
                </span>
                {(contract.overdue || !contract.photosComplete || contract.unlicensedDriver) && (
                  <span className={styles.badges}>
                    {contract.overdue && <Badge tone="warn">{t('overdue')}</Badge>}
                    {missing > 0 && (
                      <Badge tone="bad">{t('missingPhotos', { count: missing })}</Badge>
                    )}
                    {missing === 0 && !contract.photosComplete && (
                      <Badge tone="bad">{t('photosIncomplete')}</Badge>
                    )}
                    {contract.unlicensedDriver && <Badge tone="info">{t('unlicensed')}</Badge>}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
