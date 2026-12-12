import { Plus, Truck } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Badge } from '~/components/ui/badge/badge';
import { Button } from '~/components/ui/button/button';
import { ButtonLink } from '~/components/ui/button/button-link';
import { PageHeader } from '~/components/ui/page-header/page-header';
import styles from './holds-page.module.css';
import { useHoldsPage } from './use-holds-page';

/** ADM-HOLD01: bikes held for guests, the next pick-up first. */
export function HoldsPage() {
  const t = useTranslations('holds');
  const tc = useTranslations('common');
  const page = useHoldsPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        actions={
          <ButtonLink variant="accent" to="/holds/new">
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
      {page.filter && (
        <p className={styles.filter}>
          <span>{page.filter.text}</span>
          <Link to={page.filter.clearHref} className={styles.clear}>
            {t('clearFilter')}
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
      {page.holds?.length === 0 && <p>{t(`empty.${page.tab}`)}</p>}
      <ul className={styles.list}>
        {page.holds?.map((hold) => (
          <li key={hold.id}>
            <Link to={`/holds/${hold.id}`} className={styles.card}>
              <span className={styles.name}>{hold.customer.fullName}</span>
              <span className={styles.vehicle}>
                {hold.vehicle.plate} · {hold.vehicle.bikeModelName}
              </span>
              <span className={styles.when}>{page.timeRange(hold)}</span>
              {(hold.overdue || hold.delivery !== null) && (
                <span className={styles.badges}>
                  {hold.overdue && <Badge tone="warn">{t('overdue')}</Badge>}
                  {hold.delivery !== null && (
                    <Badge tone="info">
                      <Truck aria-hidden="true" className={styles.icon} />
                      {t('delivery')}
                    </Badge>
                  )}
                </span>
              )}
              {hold.cancelReason !== null && hold.cancelReason !== '' && (
                <span className={styles.reason}>{hold.cancelReason}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
