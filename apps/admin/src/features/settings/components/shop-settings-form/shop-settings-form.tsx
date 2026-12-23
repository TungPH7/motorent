import type { ShopSettings } from '@motorent/contracts/settings';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { TextField } from '~/components/ui/text-field/text-field';
import { useShopSettingsForm } from '../../model/use-shop-settings-form';
import { DeliverySettingsFields } from '../delivery-settings-fields/delivery-settings-fields';
import { OpeningHoursField } from '../opening-hours-field/opening-hours-field';
import styles from './shop-settings-form.module.css';

/** The three cards of ADM-SET01 in one form, saved together. */
export function ShopSettingsForm({ settings }: { settings: ShopSettings }) {
  const t = useTranslations('settings');
  const tc = useTranslations('common');
  const { form, onSubmit, isSubmitting, applyMondayToAll } = useShopSettingsForm(settings);
  const { errors } = form.formState;
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <Card title={t('shopCard')}>
        <div className={styles.fields}>
          <TextField
            label={t('shopName')}
            autoComplete="organization"
            error={errors.shopName?.message}
            {...form.register('shopName')}
          />
          <TextField
            label={t('shortName')}
            hint={t('shortNameHint')}
            autoComplete="off"
            error={errors.shortName?.message}
            {...form.register('shortName')}
          />
          <TextField
            label={t('phone')}
            type="tel"
            autoComplete="tel"
            error={errors.phone?.message}
            {...form.register('phone')}
          />
          <TextField
            label={t('email')}
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...form.register('email')}
          />
          <TextField
            label={t('address')}
            autoComplete="street-address"
            className={styles.wide}
            error={errors.address?.message}
            {...form.register('address')}
          />
          <TextField
            label={t('mapPoint')}
            hint={t('mapPointHint')}
            autoComplete="off"
            inputMode="text"
            className={styles.wide}
            error={errors.mapPoint?.message}
            {...form.register('mapPoint')}
          />
        </div>
      </Card>
      <OpeningHoursField form={form} onApplyToAll={applyMondayToAll} />
      <DeliverySettingsFields form={form} />
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {tc('save')}
        </Button>
      </div>
    </form>
  );
}
