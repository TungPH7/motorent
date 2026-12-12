import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { ExtensionForm } from './extension-form';
import styles from './extension-page.module.css';
import { useExtensionPage } from './use-extension-page';

/** ADM-RENT04: an extension, written as an addendum to the paper contract (part 5). */
export function ExtensionPage() {
  const t = useTranslations();
  const page = useExtensionPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('contracts.extend.title', { paperNumber: page.ready?.contract.paperNumber ?? '' })}
        back={{ to: `/contracts/${page.id}`, label: t('contracts.extend.back') }}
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
        <ExtensionForm
          contract={page.ready.contract}
          fleet={page.ready.fleet}
          currentReturn={page.currentReturn(page.ready.contract)}
        />
      )}
    </section>
  );
}
