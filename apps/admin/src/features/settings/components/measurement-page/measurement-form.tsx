import type { ShopSettings } from '@motorent/contracts/settings';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { TextField } from '~/components/ui/text-field/text-field';
import { useMeasurementForm } from '../../model/use-measurement-form';
import styles from './measurement-page.module.css';

/** The five ids of ADM-SET07 in one form; an empty field switches that part off. */
export function MeasurementForm({ settings }: { settings: ShopSettings }) {
  const t = useTranslations('measurement');
  const tc = useTranslations('common');
  const { form, onSubmit, isSubmitting } = useMeasurementForm(settings);
  const { errors } = form.formState;
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <p className={styles.notice}>{t('notice')}</p>
      <Card>
        <div className={styles.fields}>
          <TextField
            label={t('ga4Id')}
            hint={t('ga4IdHint')}
            autoComplete="off"
            spellCheck={false}
            error={errors.ga4Id?.message}
            {...form.register('ga4Id')}
          />
          <TextField
            label={t('adsId')}
            hint={t('adsIdHint')}
            autoComplete="off"
            spellCheck={false}
            error={errors.adsId?.message}
            {...form.register('adsId')}
          />
          <TextField
            label={t('adsChatLabel')}
            hint={t('adsLabelHint')}
            autoComplete="off"
            spellCheck={false}
            error={errors.adsChatLabel?.message}
            {...form.register('adsChatLabel')}
          />
          <TextField
            label={t('adsCallLabel')}
            hint={t('adsLabelHint')}
            autoComplete="off"
            spellCheck={false}
            error={errors.adsCallLabel?.message}
            {...form.register('adsCallLabel')}
          />
          <TextField
            label={t('naverVerification')}
            hint={t('naverVerificationHint')}
            autoComplete="off"
            spellCheck={false}
            error={errors.naverVerification?.message}
            {...form.register('naverVerification')}
          />
        </div>
      </Card>
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {tc('save')}
        </Button>
      </div>
    </form>
  );
}
