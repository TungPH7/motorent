import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { SwapForm } from './swap-form';
import styles from './swap-page.module.css';
import { useSwapPage } from './use-swap-page';

/** ADM-RENT05: another bike for the rest of the rental, written as an addendum (part 5). */
export function SwapPage() {
  const t = useTranslations();
  const page = useSwapPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('contracts.swap.title', { paperNumber: page.ready?.contract.paperNumber ?? '' })}
        back={{ to: `/contracts/${page.id}`, label: t('contracts.swap.back') }}
      />
      {page.isLoading && <p role="status">{t('common.loading')}</p>}
      {page.errorText !== null && (
        <div role="alert" className={styles.error}>
          <p>{page.errorText}</p>
          <Button variant="ghost" size="sm" onClick={page.retry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {page.closed && <p role="alert">{t('errors.CONTRACT_NOT_ACTIVE')}</p>}
      {page.ready && !page.closed && (
        <SwapForm contract={page.ready.contract} fleet={page.ready.fleet} />
      )}
    </section>
  );
}
