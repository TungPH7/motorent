import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { ListRow } from '~/components/ui/list-row/list-row';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { CreateLocationForm, EditLocationForm } from './location-forms';
import styles from './locations-page.module.css';
import { useLocationsPage } from './use-locations-page';

/** ADM-SET03: the shop's locations (owner only). */
export function LocationsPage() {
  const t = useTranslations();
  const { locations, isLoading, errorText, retry, active, editingId, startEditing, stopEditing } =
    useLocationsPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('locations.title')}
        subtitle={t('locations.subtitle')}
        back={{ to: '/settings', label: t('settings.back') }}
      />
      <Card title={t('locations.createCard')}>
        <CreateLocationForm />
      </Card>
      {isLoading && <p role="status">{t('common.loading')}</p>}
      {errorText !== null && (
        <div role="alert" className={styles.error}>
          <p>{errorText}</p>
          <Button variant="ghost" size="sm" onClick={retry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {locations?.length === 0 && <p>{t('locations.empty')}</p>}
      <ul className={styles.list}>
        {locations?.map((location) => (
          <li key={location.id} className={styles.item}>
            {editingId === location.id ? (
              <EditLocationForm location={location} onDone={stopEditing} />
            ) : (
              <ListRow
                name={location.name}
                isActive={active.isActive(location)}
                isSaving={active.isSaving(location)}
                onToggle={(isActive) => active.toggle(location, isActive)}
                onEdit={() => startEditing(location.id)}
              >
                <span className={styles.name}>{location.name}</span>
                <span className={styles.address}>{location.address}</span>
              </ListRow>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
