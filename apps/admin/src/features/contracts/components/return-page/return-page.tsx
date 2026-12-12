import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { ReturnForm } from './return-form';
import styles from './return-page.module.css';
import { useReturnPage } from './use-return-page';

/** ADM-RENT06: the return record, in the order of the paper (part 3). */
export function ReturnPage() {
  const t = useTranslations();
  const page = useReturnPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('contracts.return.title', { paperNumber: page.ready?.contract.paperNumber ?? '' })}
        back={{ to: `/contracts/${page.id}`, label: t('contracts.return.back') }}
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
        <ReturnForm
          contract={page.ready.contract}
          fleet={page.ready.fleet}
          settings={page.ready.settings}
          feeTable={page.ready.feeTable}
          missingPhotoKinds={page.missingPhotoKinds}
        />
      )}
    </section>
  );
}
