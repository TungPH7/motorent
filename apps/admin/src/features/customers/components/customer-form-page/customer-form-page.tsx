import { FileSignature, NotebookPen } from 'lucide-react';
import { useTranslations } from 'use-intl';
import { ButtonLink } from '~/components/ui/button/button-link';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { DriversCard } from '../drivers-card/drivers-card';
import { CustomerForm } from './customer-form';
import styles from './customer-form-page.module.css';
import { useCustomerFormPage } from './use-customer-form-page';

/** ADM-CUST02: add or correct a customer, and keep who rides the bike. */
export function CustomerFormPage() {
  const t = useTranslations();
  const { mode, customer, isLoading, notFound } = useCustomerFormPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={customer?.fullName ?? t('customers.createTitle')}
        subtitle={
          customer ? t('customers.rentalCount', { count: customer.rentalCount }) : undefined
        }
        back={{ to: '/customers', label: t('customers.back') }}
        actions={
          customer && (
            <>
              <ButtonLink
                variant="ghost"
                to={`/contracts?customerId=${encodeURIComponent(customer.id)}`}
              >
                <FileSignature aria-hidden="true" className={styles.icon} />
                {t('customers.contracts')}
              </ButtonLink>
              <ButtonLink
                variant="ghost"
                to={`/holds?customerId=${encodeURIComponent(customer.id)}`}
              >
                <NotebookPen aria-hidden="true" className={styles.icon} />
                {t('customers.holds')}
              </ButtonLink>
            </>
          )
        }
      />
      {isLoading && <p role="status">{t('common.loading')}</p>}
      {notFound && <p role="alert">{t('customers.notFound')}</p>}
      {mode === 'create' && <CustomerForm customer={undefined} />}
      {customer && (
        <>
          <CustomerForm key={customer.id} customer={customer} />
          <DriversCard customer={customer} />
        </>
      )}
    </section>
  );
}
