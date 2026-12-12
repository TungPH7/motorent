import { FUEL_PERCENT_MAX, MAX_ITEMS_GIVEN, PAYMENT_METHODS } from '@motorent/contracts/contracts';
import type { FleetResponse } from '@motorent/contracts/fleet';
import type { ShopSettings } from '@motorent/contracts/settings';
import { TriangleAlert } from 'lucide-react';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { ConflictWarning } from '~/components/rental/conflict-warning/conflict-warning';
import { CustomerPicker } from '~/components/rental/customer-picker/customer-picker';
import { DeliveryFields } from '~/components/rental/delivery-fields/delivery-fields';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { CheckboxField } from '~/components/ui/checkbox-field/checkbox-field';
import { DateTimeField } from '~/components/ui/date-time-field/date-time-field';
import { MoneyField } from '~/components/ui/money-field/money-field';
import { NumberField } from '~/components/ui/number-field/number-field';
import { SelectField } from '~/components/ui/select-field/select-field';
import { SliderField } from '~/components/ui/slider-field/slider-field';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import { asRentalForm } from '~/lib/rental/rental-form';
import { FUEL_STEP_PERCENT, type ContractStart } from '../../model/contract-form-values';
import { useContractForm } from '../../model/use-contract-form';
import { DocumentFields } from '../document-fields/document-fields';
import { DriversPicker } from '../drivers-picker/drivers-picker';
import styles from './contract-form-page.module.css';
import { useContractFormView } from './use-contract-form-view';

/** Decimals of foreign cash (cents). */
const FOREIGN_DECIMALS = 2;

export interface ContractFormProps {
  start: ContractStart;
  fleet: FleetResponse;
  settings: ShopSettings;
}

/**
 * The cards follow the paper (docs/hop-dong/mau-hop-dong.md): number, renter, riders, bike and
 * times, delivery, money, deposit, handover record, undertaking. The inputs live outside the
 * submit form so the document and rider forms inside the cards stay forms of their own.
 */
export function ContractForm({ start, fleet, settings }: ContractFormProps) {
  const t = useTranslations();
  const contract = useContractForm(start, fleet, settings);
  const { form, quote, customerDetail, lacking, model } = contract;
  const view = useContractFormView(form, contract.vehicles, contract.bikeModels, model, quote);
  const { errors } = form.formState;
  const needsDocument =
    customerDetail !== undefined &&
    (customerDetail.documentType === null || customerDetail.documentNumber === null);
  return (
    <div className={styles.form}>
      <Card title={t('contracts.paperCard')}>
        <TextField
          label={t('contracts.paperNumber')}
          hint={t('contracts.paperNumberHint')}
          autoComplete="off"
          error={errors.paperNumber?.message}
          {...form.register('paperNumber')}
        />
      </Card>

      <Card title={t('contracts.customerCard')}>
        <Controller
          control={form.control}
          name="customer"
          render={({ field }) => (
            <CustomerPicker
              value={field.value}
              onChange={(next) => {
                field.onChange(next);
                form.setValue('driverIds', []);
              }}
              error={
                errors.customer ? (errors.customer.message ?? t('holds.pickCustomer')) : undefined
              }
            />
          )}
        />
        {needsDocument && <DocumentFields customer={customerDetail} />}
      </Card>

      {customerDetail && (
        <Card title={t('contracts.driversCard')}>
          <Controller
            control={form.control}
            name="driverIds"
            render={({ field }) => (
              <DriversPicker
                key={customerDetail.id}
                customer={customerDetail}
                value={field.value}
                onChange={field.onChange}
                error={errors.driverIds ? t('contracts.pickDrivers') : undefined}
              />
            )}
          />
        </Card>
      )}

      <Card title={t('contracts.timeCard')}>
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
                label={t('contracts.returnAt')}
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

      <Card title={t('contracts.deliveryCard')}>
        <DeliveryFields form={asRentalForm(form)} locationId={view.locationId} />
      </Card>

      <Card title={t('contracts.moneyCard')}>
        {quote === null ? (
          <p className={styles.muted}>{t('contracts.listedNeedsTimes')}</p>
        ) : (
          <div className={styles.fields}>
            <p className={styles.listed}>
              <span>{t('contracts.listedRent')}</span>
              <strong>{t('common.vnd', { amount: quote.rent.totalVnd })}</strong>
            </p>
            <Controller
              control={form.control}
              name="paperRentVnd"
              render={({ field, fieldState }) => (
                <MoneyField
                  label={t('contracts.paperRent')}
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                />
              )}
            />
            {view.deliveryOn && (
              <>
                <p className={styles.listed}>
                  <span>{t('contracts.listedDeliveryFee')}</span>
                  <strong>
                    {quote.deliveryFeeVnd === null || quote.deliveryFeeVnd === undefined
                      ? t('holds.quote.needsDistance')
                      : t('common.vnd', { amount: quote.deliveryFeeVnd })}
                  </strong>
                </p>
                <Controller
                  control={form.control}
                  name="paperDeliveryFeeVnd"
                  render={({ field, fieldState }) => (
                    <MoneyField
                      label={t('contracts.paperDeliveryFee')}
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                    />
                  )}
                />
              </>
            )}
          </div>
        )}
        {view.adjustmentLines.length > 0 && (
          <div className={styles.adjustment}>
            <ul className={styles.lines}>
              {view.adjustmentLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <TextField
              label={view.reasonLabel}
              autoComplete="off"
              error={errors.adjustmentReason?.message}
              {...form.register('adjustmentReason')}
            />
          </div>
        )}
      </Card>

      <Card title={t('contracts.paymentCard')}>
        <div className={styles.fields}>
          <Controller
            control={form.control}
            name="rentPaidVnd"
            render={({ field, fieldState }) => (
              <MoneyField
                label={t('contracts.rentPaid')}
                hint={
                  contract.longRental ? t('contracts.firstPeriodHint', { days: 30 }) : undefined
                }
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
          <SelectField label={t('contracts.method')} {...form.register('paymentMethod')}>
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {t(`contracts.methods.${method}`)}
              </option>
            ))}
          </SelectField>
        </div>
        {view.deliveryOn && <p className={styles.muted}>{t('contracts.deliveryPaidNote')}</p>}
        <SwitchField label={t('contracts.foreignOn')} {...form.register('foreignOn')} />
        {view.foreignOn && (
          <div className={styles.fields}>
            <TextField
              label={t('contracts.foreignCurrency')}
              hint={t('contracts.foreignCurrencyHint')}
              autoComplete="off"
              maxLength={3}
              error={errors.foreignCurrency?.message}
              {...form.register('foreignCurrency')}
            />
            <Controller
              control={form.control}
              name="foreignAmount"
              render={({ field, fieldState }) => (
                <NumberField
                  label={t('contracts.foreignAmount')}
                  fractionDigits={FOREIGN_DECIMALS}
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
        )}
      </Card>

      <Card title={t('contracts.depositCard')}>
        <div className={styles.fields}>
          <Controller
            control={form.control}
            name="depositVnd"
            render={({ field, fieldState }) => (
              <MoneyField
                label={t('contracts.deposit')}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
          <SelectField label={t('contracts.depositMethod')} {...form.register('depositMethod')}>
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {t(`contracts.methods.${method}`)}
              </option>
            ))}
          </SelectField>
        </div>
        <p className={styles.muted}>{t('contracts.guarantee')}</p>
      </Card>

      <Card title={t('contracts.handoverCard')}>
        <div className={styles.fields}>
          <Controller
            control={form.control}
            name="pickupOdometerKm"
            render={({ field, fieldState }) => (
              <NumberField
                label={t('contracts.odometer')}
                unit={t('fields.km')}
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
            name="fuelPercent"
            render={({ field }) => (
              <SliderField
                label={view.fuelLabel}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                min={0}
                max={FUEL_PERCENT_MAX}
                step={FUEL_STEP_PERCENT}
                valueText={view.fuelText}
              />
            )}
          />
          <Controller
            control={form.control}
            name="helmets"
            render={({ field, fieldState }) => (
              <NumberField
                label={t('contracts.helmets')}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                max={MAX_ITEMS_GIVEN}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={form.control}
            name="raincoats"
            render={({ field, fieldState }) => (
              <NumberField
                label={t('contracts.raincoats')}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                max={MAX_ITEMS_GIVEN}
                error={fieldState.error?.message}
              />
            )}
          />
        </div>
        <SwitchField
          label={t('contracts.registrationCopy')}
          {...form.register('registrationCopy')}
        />
      </Card>

      {lacking.length > 0 && model && (
        <Card title={t('contracts.undertakingCard')}>
          <ul className={styles.warning}>
            {lacking.map((driver) => (
              <li key={driver.id}>
                <TriangleAlert aria-hidden="true" className={styles.icon} />
                {t('contracts.unlicensedRider', {
                  name: driver.fullName,
                  held: driver.licenseClass,
                  needed: model.licenseClass,
                })}
              </li>
            ))}
          </ul>
          <CheckboxField
            label={t('contracts.unlicensedAcknowledged')}
            error={errors.unlicensedAcknowledged?.message}
            {...form.register('unlicensedAcknowledged')}
          />
        </Card>
      )}

      <Card title={t('contracts.noteCard')}>
        <TextField
          label={t('contracts.note')}
          autoComplete="off"
          error={errors.note?.message}
          {...form.register('note')}
        />
      </Card>

      <form
        className={styles.submit}
        onSubmit={(event) => void contract.onSubmit(event)}
        noValidate
      >
        {contract.clash && (
          <ConflictWarning
            conflicts={contract.clash.conflicts}
            onHoldAnyway={() => void contract.saveAnyway()}
            onRevise={contract.revise}
            busy={contract.isSubmitting}
            confirmLabel={t('contracts.saveAnyway')}
          />
        )}
        <div className={styles.actions}>
          <Button variant="accent" type="submit" loading={contract.isSubmitting}>
            {t('contracts.submit')}
          </Button>
        </div>
      </form>
    </div>
  );
}
