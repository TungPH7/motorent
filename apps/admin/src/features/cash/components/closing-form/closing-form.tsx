import type { CashPeriod } from '@motorent/contracts/cash';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { MoneyField } from '~/components/ui/money-field/money-field';
import { TextField } from '~/components/ui/text-field/text-field';
import styles from './closing-form.module.css';
import { useClosingForm } from './use-closing-form';

/** The person counts their drawer and hands it in (§6.3.4). */
export function ClosingForm({
  period,
  userId,
}: {
  period: CashPeriod;
  userId: string | undefined;
}) {
  const t = useTranslations('cash');
  const form = useClosingForm(period, userId);
  return (
    <form className={styles.form} onSubmit={form.onSubmit} noValidate>
      <MoneyField
        label={t('fromOwner')}
        hint={t('fromOwnerHint')}
        value={form.fromOwner}
        onChange={form.setFromOwner}
      />
      <MoneyField
        label={t('counted')}
        value={form.counted}
        onChange={form.setCounted}
        error={form.errors.counted}
      />
      <TextField
        label={t('note')}
        hint={form.differs ? t('noteHint') : undefined}
        value={form.note}
        onChange={(event) => form.setNote(event.target.value)}
        error={form.errors.note}
        autoComplete="off"
      />
      {form.nothingToClose && <p className={styles.muted}>{t('nothingToClose')}</p>}
      <Button
        variant="accent"
        type="submit"
        loading={form.isSubmitting}
        disabled={form.nothingToClose}
      >
        {t('close')}
      </Button>
    </form>
  );
}
