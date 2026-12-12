import { LICENSE_CLASSES, licenseClassSchema } from '@motorent/contracts/fleet';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { DateField } from '~/components/ui/date-field/date-field';
import { SelectField } from '~/components/ui/select-field/select-field';
import { TextField } from '~/components/ui/text-field/text-field';
import { useDriverForm, type DriverDraft } from '../../model/use-driver-form';
import styles from './drivers-card.module.css';

/** An empty text or date means "none". */
const blankAsNull = (value: string | null) =>
  value === null || value.trim() === '' ? null : value;

export interface DriverFormProps {
  customerId: string;
  draft: DriverDraft;
  onDone: () => void;
}

export function DriverForm({ customerId, draft, onDone }: DriverFormProps) {
  const t = useTranslations('drivers');
  const { form, onSubmit, chooseClass, licensed, isSubmitting } = useDriverForm(
    customerId,
    draft,
    onDone,
  );
  const { errors } = form.formState;
  const classField = form.register('licenseClass');
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{t('formTitle')}</legend>
        <div className={styles.fields}>
          <TextField
            label={t('fullName')}
            autoComplete="off"
            error={errors.fullName?.message}
            {...form.register('fullName')}
          />
          <SelectField
            label={t('licenseClass')}
            error={errors.licenseClass?.message}
            {...classField}
            onChange={(event) => chooseClass(licenseClassSchema.parse(event.target.value))}
          >
            {LICENSE_CLASSES.map((licenseClass) => (
              <option key={licenseClass} value={licenseClass}>
                {t(`licenseClasses.${licenseClass}`)}
              </option>
            ))}
          </SelectField>
          {licensed && (
            <>
              <TextField
                label={t('licenseNumber')}
                autoComplete="off"
                spellCheck={false}
                error={errors.licenseNumber?.message}
                {...form.register('licenseNumber', { setValueAs: blankAsNull })}
              />
              <DateField
                label={t('licenseIssuedOn')}
                error={errors.licenseIssuedOn?.message}
                {...form.register('licenseIssuedOn', { setValueAs: blankAsNull })}
              />
            </>
          )}
        </div>
        <div className={styles.actions}>
          <Button variant="ghost" onClick={onDone}>
            {t('cancel')}
          </Button>
          <Button variant="accent" type="submit" loading={isSubmitting}>
            {t('save')}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
