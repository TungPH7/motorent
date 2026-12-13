import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { useSettingsPage } from '../settings-page/use-settings-page';
import { ChatSettingsForm } from './chat-settings-form';
import styles from './chat-settings-page.module.css';

/** ADM-SET05: the site's chat buttons and the Google review link (owner only). */
export function ChatSettingsPage() {
  const t = useTranslations();
  const { settings, isLoading, errorText, retry } = useSettingsPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('chat.title')}
        subtitle={t('chat.subtitle')}
        back={{ to: '/settings', label: t('settings.back') }}
      />
      {isLoading && <p role="status">{t('common.loading')}</p>}
      {errorText !== null && (
        <div role="alert" className={styles.error}>
          <p>{errorText}</p>
          <Button variant="ghost" size="sm" onClick={retry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {settings && <ChatSettingsForm settings={settings} />}
    </section>
  );
}
