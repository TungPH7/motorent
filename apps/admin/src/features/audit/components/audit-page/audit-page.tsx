import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { DateField } from '~/components/ui/date-field/date-field';
import { FilterFold } from '~/components/ui/filter-fold/filter-fold';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { SelectField } from '~/components/ui/select-field/select-field';
import { AuditEntry } from '../audit-entry/audit-entry';
import styles from './audit-page.module.css';
import { useAuditPage } from './use-audit-page';

/** ADM-AUDIT01: who did what and when, with old and new values (owner; spec §6.3.4). */
export function AuditPage() {
  const t = useTranslations('audit');
  const tc = useTranslations('common');
  const page = useAuditPage();
  return (
    <section className={styles.page}>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <FilterFold label={t('filtersToggle', { count: page.activeFilterCount })}>
        <div className={styles.filters}>
          <SelectField
            label={t('actor')}
            value={page.filters.actorId ?? ''}
            onChange={(event) => page.setFilter('actorId', event.target.value)}
          >
            <option value="">{t('anyone')}</option>
            {page.actors.map((actor) => (
              <option key={actor.id} value={actor.id}>
                {actor.name}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('entity')}
            value={page.filters.entityType ?? ''}
            onChange={(event) => page.setFilter('entityType', event.target.value)}
          >
            <option value="">{t('anyEntity')}</option>
            {page.entityTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('action')}
            value={page.filters.action ?? ''}
            onChange={(event) => page.setFilter('action', event.target.value)}
          >
            <option value="">{t('anyAction')}</option>
            {page.actions.map((action) => (
              <option key={action.value} value={action.value}>
                {action.label}
              </option>
            ))}
          </SelectField>
          <DateField
            label={t('from')}
            value={page.filters.from ?? ''}
            onChange={(event) => page.setFilter('from', event.target.value)}
          />
          <DateField
            label={t('to')}
            value={page.filters.to ?? ''}
            onChange={(event) => page.setFilter('to', event.target.value)}
          />
        </div>
      </FilterFold>
      {page.isLoading && <p role="status">{tc('loading')}</p>}
      {page.errorText !== null && (
        <div role="alert">
          <p>{page.errorText}</p>
          <Button variant="ghost" size="sm" onClick={page.retry}>
            {tc('retry')}
          </Button>
        </div>
      )}
      {!page.isLoading && page.entries.length === 0 && <p className={styles.muted}>{t('empty')}</p>}
      <ul className={styles.list}>
        {page.entries.map((entry) => (
          <AuditEntry key={entry.id} entry={entry} />
        ))}
      </ul>
      {page.hasMore && (
        <Button variant="ghost" loading={page.isLoadingMore} onClick={page.loadMore}>
          {t('more')}
        </Button>
      )}
    </section>
  );
}
