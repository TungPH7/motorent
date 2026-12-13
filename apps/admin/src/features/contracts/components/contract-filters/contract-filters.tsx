import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { DateField } from '~/components/ui/date-field/date-field';
import { FilterFold } from '~/components/ui/filter-fold/filter-fold';
import { SelectField } from '~/components/ui/select-field/select-field';
import { TextField } from '~/components/ui/text-field/text-field';
import type { LookupFilters } from '../contracts-page/use-contracts-page';
import styles from './contract-filters.module.css';
import { useContractFilters } from './use-contract-filters';

export interface ContractFiltersProps {
  current: LookupFilters;
  /** Who entered the contract: the owner's filter only. */
  staffOptions: readonly { id: string; name: string }[] | null;
  vehicleOptions: readonly { id: string; plate: string }[];
  onApply: (next: LookupFilters) => void;
  clearHref: string | null;
}

/** "Tra cứu" (§6.10): who rented which bike to whom, and when. */
export function ContractFilters({
  current,
  staffOptions,
  vehicleOptions,
  onApply,
  clearHref,
}: ContractFiltersProps) {
  const t = useTranslations('contracts.filters');
  const form = useContractFilters(current, onApply);
  return (
    <FilterFold label={t('toggle', { count: form.activeCount })}>
      <form className={styles.form} onSubmit={form.onSubmit} aria-label={t('title')}>
        <TextField
          label={t('q')}
          value={form.values.q}
          onChange={(event) => form.set('q', event.target.value)}
          className={styles.wide}
          autoComplete="off"
        />
        {staffOptions !== null && (
          <SelectField
            label={t('staff')}
            value={form.values.createdById}
            onChange={(event) => form.set('createdById', event.target.value)}
          >
            <option value="">{t('anyStaff')}</option>
            {staffOptions.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </SelectField>
        )}
        <SelectField
          label={t('vehicle')}
          value={form.values.vehicleId}
          onChange={(event) => form.set('vehicleId', event.target.value)}
        >
          <option value="">{t('anyVehicle')}</option>
          {vehicleOptions.map((vehicle) => (
            <option key={vehicle.id} value={vehicle.id}>
              {vehicle.plate}
            </option>
          ))}
        </SelectField>
        <DateField
          label={t('from')}
          value={form.values.from}
          onChange={(event) => form.set('from', event.target.value)}
        />
        <DateField
          label={t('to')}
          value={form.values.to}
          onChange={(event) => form.set('to', event.target.value)}
        />
        <div className={styles.actions}>
          <Button variant="accent" type="submit" size="sm">
            {t('search')}
          </Button>
          {clearHref !== null && (
            <Link to={clearHref} className={styles.clear}>
              {t('clear')}
            </Link>
          )}
        </div>
      </form>
    </FilterFold>
  );
}
