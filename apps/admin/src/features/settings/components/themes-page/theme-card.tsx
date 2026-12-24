import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { DateField } from '~/components/ui/date-field/date-field';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import type { ThemesForm } from '../../model/use-themes-form';
import styles from './themes-page.module.css';
import type { ThemeCardView } from './use-themes-page';

export interface ThemeCardProps {
  form: ThemesForm;
  card: ThemeCardView;
  onReset: () => void;
}

/** One theme: its name, switch, accent swatches and the days it runs. */
export function ThemeCard({ form, card, onReset }: ThemeCardProps) {
  const t = useTranslations('themes');
  const { key } = card;
  const errors = form.formState.errors[key];
  const dated = key === 'FIREWORKS';
  return (
    <fieldset className={styles.card}>
      <legend className={styles.name}>{t(`names.${key}`)}</legend>
      <div className={styles.swatches}>
        <span
          role="img"
          aria-label={t('swatchLight')}
          className={`${styles.swatch} ${styles.light}`}
          data-theme-key={key}
        />
        <span
          role="img"
          aria-label={t('swatchDark')}
          className={`${styles.swatch} ${styles.dark}`}
          data-theme-key={key}
        />
      </div>
      <p className={card.active ? styles.statusActive : styles.status}>
        {card.active
          ? t('status.active')
          : !card.enabled
            ? t('status.off')
            : card.next
              ? t('status.next', { from: card.next.from, to: card.next.to })
              : card.past
                ? t('status.past', card.past)
                : t('status.noDates')}
      </p>
      <Controller
        control={form.control}
        name={`${key}.enabled`}
        render={({ field }) => (
          <SwitchField
            label={t('enable')}
            name={field.name}
            ref={field.ref}
            checked={field.value}
            onBlur={field.onBlur}
            onChange={(event) => field.onChange(event.target.checked)}
          />
        )}
      />
      <div className={styles.days}>
        <DateField
          label={t('from')}
          error={errors?.startsOn?.message}
          {...form.register(`${key}.startsOn`)}
        />
        <DateField
          label={t('to')}
          error={errors?.endsOn?.message}
          {...form.register(`${key}.endsOn`)}
        />
      </div>
      {dated ? (
        <p className={styles.hint}>{t('fireworksNote')}</p>
      ) : (
        <>
          {(key === 'TET' || key === 'MID_AUTUMN') && card.anchor && (
            <p className={styles.hint}>
              {t(`anchor.${key}`, { year: card.anchor.year, date: card.anchor.date })}
            </p>
          )}
          <Button variant="ghost" size="sm" onClick={onReset}>
            {key === 'CHRISTMAS' ? t('reset') : t('resetLunar')}
          </Button>
        </>
      )}
    </fieldset>
  );
}
