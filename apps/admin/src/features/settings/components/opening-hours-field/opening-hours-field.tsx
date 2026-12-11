import { WEEKDAYS } from '@motorent/contracts/settings';
import { Controller, useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import type { ShopSettingsForm } from '../../model/use-shop-settings-form';
import styles from './opening-hours-field.module.css';

export interface OpeningHoursFieldProps {
  form: ShopSettingsForm;
  onApplyToAll: () => void;
}

/** One row per weekday, Monday first: open or not, and from when to when. */
export function OpeningHoursField({ form, onApplyToAll }: OpeningHoursFieldProps) {
  const t = useTranslations('settings');
  const days = useWatch({ control: form.control, name: 'openingHours' });
  const errors = form.formState.errors.openingHours;
  return (
    <Card
      title={t('hoursCard')}
      actions={
        <Button variant="ghost" size="sm" onClick={onApplyToAll}>
          {t('applyToAll')}
        </Button>
      }
    >
      <div className={styles.days}>
        {WEEKDAYS.map((day, index) => (
          <fieldset key={day} className={styles.day}>
            <legend className={styles.dayName}>{t(`weekdays.${day}`)}</legend>
            <Controller
              control={form.control}
              name={`openingHours.${index}.closed`}
              render={({ field }) => (
                <SwitchField
                  label={t('open')}
                  name={field.name}
                  ref={field.ref}
                  checked={!field.value}
                  onBlur={field.onBlur}
                  onChange={(event) => field.onChange(!event.target.checked)}
                />
              )}
            />
            {days[index]?.closed ? (
              <p className={styles.closed}>{t('closedAllDay')}</p>
            ) : (
              <div className={styles.times}>
                <TextField
                  type="time"
                  label={t('opensAt')}
                  error={errors?.[index]?.opensAt?.message}
                  {...form.register(`openingHours.${index}.opensAt`)}
                />
                <TextField
                  type="time"
                  label={t('closesAt')}
                  error={errors?.[index]?.closesAt?.message}
                  {...form.register(`openingHours.${index}.closesAt`)}
                />
              </div>
            )}
          </fieldset>
        ))}
      </div>
    </Card>
  );
}
