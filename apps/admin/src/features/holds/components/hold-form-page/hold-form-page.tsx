import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { HoldForm } from './hold-form';
import styles from './hold-form-page.module.css';
import { useHoldFormPage } from './use-hold-form-page';

/** ADM-HOLD02: hold a bike for a guest, or change or cancel a hold. */
export function HoldFormPage() {
  const t = useTranslations();
  const { hold, ready, defaults, errorText, isLoading, retry } = useHoldFormPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={hold?.customer.fullName ?? t('holds.createTitle')}
        subtitle={hold ? `${hold.vehicle.plate} · ${hold.vehicle.bikeModelName}` : undefined}
        back={{ to: '/holds', label: t('holds.back') }}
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
      {ready && (
        <HoldForm
          key={ready.hold?.id ?? 'new'}
          hold={ready.hold}
          fleet={ready.fleet}
          settings={ready.settings}
          defaults={defaults}
        />
      )}
    </section>
  );
}
