import type { ShopSettings } from '@motorent/contracts/settings';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { useThemesForm } from '../../model/use-themes-form';
import { ThemeCard } from './theme-card';
import styles from './themes-page.module.css';
import type { ThemeCardView } from './use-themes-page';

export interface ThemesFormProps {
  settings: ShopSettings;
  today: string;
  cards: ThemeCardView[];
}

/** The four theme cards in one form, saved together. */
export function ThemesForm({ settings, today, cards }: ThemesFormProps) {
  const tc = useTranslations('common');
  const { form, onSubmit, isSubmitting, resetDays } = useThemesForm(settings, today);
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <div className={styles.cards}>
        {cards.map((card) => (
          <ThemeCard key={card.key} form={form} card={card} onReset={() => resetDays(card.key)} />
        ))}
      </div>
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {tc('save')}
        </Button>
      </div>
    </form>
  );
}
