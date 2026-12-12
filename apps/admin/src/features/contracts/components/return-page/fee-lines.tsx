import type { FeeItem } from '@motorent/contracts/fee-items';
import {
  MAX_DAMAGE_LINES,
  MAX_FEE_ITEM_QUANTITY,
  MAX_RETURN_FEE_LINES,
} from '@motorent/contracts/contracts';
import { Controller, useFieldArray } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { MoneyField } from '~/components/ui/money-field/money-field';
import { NumberField } from '~/components/ui/number-field/number-field';
import { SelectField } from '~/components/ui/select-field/select-field';
import { TextField } from '~/components/ui/text-field/text-field';
import type { ReturnForm } from '../../model/use-return-form';
import styles from './return-page.module.css';

/** Lines from the owner's fee table (item × quantity), then any other damage and its amount. */
export function FeeLines({ form, feeTable }: { form: ReturnForm; feeTable: readonly FeeItem[] }) {
  const t = useTranslations('contracts.return');
  const fees = useFieldArray({ control: form.control, name: 'feeItems' });
  const damages = useFieldArray({ control: form.control, name: 'damages' });
  const { errors } = form.formState;
  // A rule over all the lines (an item chosen twice, one no longer used) is said above them.
  const linesError = errors.feeItems?.root?.message ?? errors.feeItems?.message;
  return (
    <div className={styles.fields}>
      {linesError !== undefined && (
        <p role="alert" className={styles.alert}>
          {linesError}
        </p>
      )}
      {fees.fields.map((line, index) => (
        <div key={line.id} className={styles.line}>
          <SelectField
            label={t('feeItem')}
            error={errors.feeItems?.[index]?.feeItemId?.message}
            {...form.register(`feeItems.${index}.feeItemId`)}
          >
            <option value="">{t('chooseFee')}</option>
            {feeTable.map((item) => (
              <option key={item.id} value={item.id}>
                {t('feeOption', { name: item.name, amount: item.amountVnd })}
              </option>
            ))}
          </SelectField>
          <Controller
            control={form.control}
            name={`feeItems.${index}.quantity`}
            render={({ field, fieldState }) => (
              <NumberField
                label={t('feeQuantity')}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                min={1}
                max={MAX_FEE_ITEM_QUANTITY}
                error={fieldState.error?.message}
              />
            )}
          />
          <Button variant="ghost" size="sm" type="button" onClick={() => fees.remove(index)}>
            {t('removeLine')}
          </Button>
        </div>
      ))}
      <Button
        variant="ghost"
        type="button"
        disabled={fees.fields.length >= MAX_RETURN_FEE_LINES || feeTable.length === 0}
        onClick={() => fees.append({ feeItemId: '', quantity: 1 })}
      >
        {t('addFee')}
      </Button>
      {damages.fields.map((line, index) => (
        <div key={line.id} className={styles.line}>
          <TextField
            label={t('damage')}
            autoComplete="off"
            error={errors.damages?.[index]?.description?.message}
            {...form.register(`damages.${index}.description`)}
          />
          <Controller
            control={form.control}
            name={`damages.${index}.amountVnd`}
            render={({ field, fieldState }) => (
              <MoneyField
                label={t('damageAmount')}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
          <Button variant="ghost" size="sm" type="button" onClick={() => damages.remove(index)}>
            {t('removeLine')}
          </Button>
        </div>
      ))}
      <Button
        variant="ghost"
        type="button"
        disabled={damages.fields.length >= MAX_DAMAGE_LINES}
        onClick={() => damages.append({ description: '', amountVnd: null })}
      >
        {t('addDamage')}
      </Button>
    </div>
  );
}
