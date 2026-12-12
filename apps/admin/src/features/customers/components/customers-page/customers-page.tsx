import { MessageCircle, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Badge } from '~/components/ui/badge/badge';
import { Button } from '~/components/ui/button/button';
import { ButtonLink } from '~/components/ui/button/button-link';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { TextField } from '~/components/ui/text-field/text-field';
import { countryName } from '~/lib/format/country-name';
import styles from './customers-page.module.css';
import { useCustomersPage } from './use-customers-page';

/** ADM-CUST01: find a guest by name, phone or document, or add one. */
export function CustomersPage() {
  const t = useTranslations();
  const { q, setQ, customers, isSearch, isLoading, errorText, retry } = useCustomersPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('customers.title')}
        subtitle={t('customers.subtitle')}
        actions={
          <ButtonLink variant="accent" to="/customers/new">
            <Plus aria-hidden="true" className={styles.addIcon} />
            {t('customers.create')}
          </ButtonLink>
        }
      />
      <TextField
        type="search"
        label={t('customers.search')}
        hint={t('customers.searchHint')}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        value={q}
        onChange={(event) => setQ(event.target.value)}
        className={styles.search}
      />
      {isLoading && <p role="status">{t('common.loading')}</p>}
      {errorText !== null && (
        <div role="alert" className={styles.error}>
          <p>{errorText}</p>
          <Button variant="ghost" size="sm" onClick={retry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {customers?.length === 0 && <p>{isSearch ? t('customers.noMatch') : t('customers.empty')}</p>}
      <ul className={styles.list}>
        {customers?.map((customer) => (
          <li key={customer.id}>
            <Link to={`/customers/${customer.id}`} className={styles.card}>
              <span className={styles.name}>{customer.fullName}</span>
              <span className={styles.phone}>
                {customer.phone}
                {customer.phoneHasWhatsApp && (
                  <Badge tone="good" className={styles.whatsapp}>
                    <MessageCircle aria-hidden="true" className={styles.badgeIcon} />
                    {t('customers.whatsapp')}
                  </Badge>
                )}
              </span>
              {(customer.nationality !== null || customer.documentNumber !== null) && (
                <span className={styles.meta}>
                  {[
                    customer.nationality === null ? null : countryName(customer.nationality),
                    customer.documentNumber,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
