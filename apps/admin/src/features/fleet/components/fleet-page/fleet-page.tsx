import { Plus } from 'lucide-react';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { ButtonLink } from '~/components/ui/button/button-link';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { BikeModelCard } from './bike-model-card';
import styles from './fleet-page.module.css';
import { useFleetPage } from './use-fleet-page';

/** ADM-FLEET01: bike models with their prices and vehicles (owner and staff). */
export function FleetPage() {
  const t = useTranslations();
  const { isOwner, groups, locationNames, isLoading, errorText, retry } = useFleetPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('fleet.title')}
        subtitle={t('fleet.subtitle')}
        actions={
          isOwner && (
            <>
              <ButtonLink variant="ghost" to="/fleet/models/new">
                <Plus aria-hidden="true" className={styles.icon} />
                {t('fleet.addModel')}
              </ButtonLink>
              <ButtonLink variant="accent" to="/fleet/vehicles/new">
                <Plus aria-hidden="true" className={styles.icon} />
                {t('fleet.addVehicle')}
              </ButtonLink>
            </>
          )
        }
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
      {groups?.length === 0 && <p>{t('fleet.empty')}</p>}
      <div className={styles.groups}>
        {groups?.map((group) => (
          <BikeModelCard
            key={group.model.id}
            group={group}
            isOwner={isOwner}
            locationNames={locationNames}
          />
        ))}
      </div>
    </section>
  );
}
