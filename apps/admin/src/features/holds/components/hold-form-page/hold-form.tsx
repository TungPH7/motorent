import type { FleetResponse } from '@motorent/contracts/fleet';
import type { Hold } from '@motorent/contracts/holds';
import type { ShopSettings } from '@motorent/contracts/settings';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { ButtonLink } from '~/components/ui/button/button-link';
import { Card } from '~/components/ui/card/card';
import { DateTimeField } from '~/components/ui/date-time-field/date-time-field';
import { SelectField } from '~/components/ui/select-field/select-field';
import { TextField } from '~/components/ui/text-field/text-field';
import type { NewHoldDefaults } from '../../model/hold-form-values';
import { useHoldForm } from '../../model/use-hold-form';
import { CancelHoldDialog } from '../cancel-hold-dialog/cancel-hold-dialog';
import { ConflictWarning } from '~/components/rental/conflict-warning/conflict-warning';
import { CustomerPicker } from '~/components/rental/customer-picker/customer-picker';
import { DeliveryFields } from '~/components/rental/delivery-fields/delivery-fields';
import { QuotePanel } from '~/components/rental/quote-panel/quote-panel';
import { asRentalForm } from '~/lib/rental/rental-form';
import styles from './hold-form-page.module.css';
import { useHoldFormView } from './use-hold-form-view';

export interface HoldFormProps {
  hold: Hold | undefined;
  fleet: FleetResponse;
  settings: ShopSettings;
  defaults: NewHoldDefaults;
}

export function HoldForm({ hold, fleet, settings, defaults }: HoldFormProps) {
  const t = useTranslations();
  const { form, vehicles, bikeModels, onSubmit, clash, holdAnyway, revise, isSubmitting } =
    useHoldForm(hold, fleet, settings, defaults);
  const view = useHoldFormView(form, hold, vehicles, bikeModels, settings);
  const { errors } = form.formState;
  return (
    <>
      <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
        {hold && view.closed && (
          <Card title={t(`holds.closed.${hold.status}`)}>
            {hold.status === 'CONVERTED' && hold.contractId !== null ? (
              <ButtonLink variant="ghost" to={`/contracts/${hold.contractId}`}>
                {t('holds.viewContract')}
              </ButtonLink>
            ) : (
              <p className={styles.muted}>
                {hold.cancelReason ? hold.cancelReason : t('holds.noCancelReason')}
              </p>
            )}
          </Card>
        )}
        <fieldset className={styles.fieldset} disabled={view.closed}>
          <Card title={t('holds.customerCard')}>
            <Controller
              control={form.control}
              name="customer"
              render={({ field }) => (
                <CustomerPicker
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.customer ? t('holds.pickCustomer') : undefined}
                />
              )}
            />
          </Card>
          <Card title={t('holds.timeCard')}>
            <div className={styles.fields}>
              <SelectField
                label={t('holds.vehicle')}
                error={errors.vehicleId ? t('holds.pickVehicle') : undefined}
                {...form.register('vehicleId', { onChange: view.onVehicleChange })}
              >
                <option value="">{t('holds.chooseVehicle')}</option>
                {view.vehicleOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </SelectField>
              <Controller
                control={form.control}
                name="pickupAt"
                render={({ field, fieldState }) => (
                  <DateTimeField
                    label={t('holds.pickupAt')}
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onChange={field.onChange}
                    error={fieldState.error?.message}
                  />
                )}
              />
              <Controller
                control={form.control}
                name="returnAt"
                render={({ field, fieldState }) => (
                  <DateTimeField
                    label={t('holds.returnAt')}
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onChange={field.onChange}
                    error={fieldState.error?.message}
                  />
                )}
              />
            </div>
          </Card>
          <Card title={t('holds.deliveryCard')}>
            <DeliveryFields form={asRentalForm(form)} locationId={view.locationId} />
          </Card>
          <QuotePanel quote={view.quote} />
          <Card title={t('holds.noteCard')}>
            <TextField
              label={t('holds.note')}
              hint={t('holds.noteHint')}
              autoComplete="off"
              error={errors.note?.message}
              {...form.register('note')}
            />
          </Card>
        </fieldset>
        {clash && (
          <ConflictWarning
            conflicts={clash.conflicts}
            onHoldAnyway={() => void holdAnyway()}
            onRevise={revise}
            busy={isSubmitting}
          />
        )}
        {!view.closed && (
          <div className={styles.actions}>
            {hold && (
              <Button variant="ghost" type="button" onClick={view.openCancel}>
                {t('holds.cancelHold')}
              </Button>
            )}
            {hold && (
              <ButtonLink
                variant="ghost"
                to={`/contracts/new?holdId=${encodeURIComponent(hold.id)}`}
              >
                {t('contracts.fromHold')}
              </ButtonLink>
            )}
            <Button variant="accent" type="submit" loading={isSubmitting}>
              {hold ? t('common.save') : t('holds.submitCreate')}
            </Button>
          </div>
        )}
      </form>
      {hold && !view.closed && (
        <CancelHoldDialog hold={hold} open={view.cancelOpen} onClose={view.closeCancel} />
      )}
    </>
  );
}
