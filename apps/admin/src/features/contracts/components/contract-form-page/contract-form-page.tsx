import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { ContractForm } from './contract-form';
import styles from './contract-form-page.module.css';
import { useContractFormPage } from './use-contract-form-page';

/** ADM-RENT03: the paper contract entered at handover, in the order of the paper. */
export function ContractFormPage() {
  const t = useTranslations();
  const page = useContractFormPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('contracts.createTitle')}
        back={{ to: '/contracts', label: t('contracts.back') }}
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
      {page.holdClosed && <p role="alert">{t('errors.HOLD_CLOSED')}</p>}
      {page.ready && !page.holdClosed && (
        <ContractForm
          key={page.formKey}
          start={page.ready.start}
          fleet={page.ready.fleet}
          settings={page.ready.settings}
        />
      )}
    </section>
  );
}
