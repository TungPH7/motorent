import { SECOND_APP_CHOICES } from '@motorent/contracts/chat';
import { ARTICLE_TAB_ORDER } from '@motorent/contracts/articles';
import { useTranslations } from 'use-intl';
import { SelectField } from '~/components/ui/select-field/select-field';
import type { ChatSettingsForm } from '../../model/use-chat-settings-form';
import styles from './chat-settings-page.module.css';

/** One select per site language: the app that goes beside WhatsApp on that language's pages. */
export function SecondAppFields({ form }: { form: ChatSettingsForm }) {
  const t = useTranslations('chat');
  const tc = useTranslations('content');
  return (
    <>
      <p className={styles.hint}>{t('secondAppsHint')}</p>
      <div className={styles.channels}>
        {ARTICLE_TAB_ORDER.map((locale) => (
          <SelectField
            key={locale}
            label={tc(`locales.${locale}`)}
            error={form.formState.errors.secondApps?.[locale]?.message}
            {...form.register(`secondApps.${locale}`)}
          >
            {SECOND_APP_CHOICES.map((app) => (
              <option key={app} value={app}>
                {t(`apps.${app}`)}
              </option>
            ))}
          </SelectField>
        ))}
      </div>
    </>
  );
}
