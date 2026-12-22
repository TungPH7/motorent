import type { ShopSettings } from '@motorent/contracts/settings';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { TextField } from '~/components/ui/text-field/text-field';
import { useChatSettingsForm } from '../../model/use-chat-settings-form';
import { ChatChannelFields } from './chat-channel-fields';
import { SecondAppFields } from './second-app-fields';
import styles from './chat-settings-page.module.css';

/** The three cards of ADM-SET05 in one form: the apps, each language's second app, the review link. */
export function ChatSettingsForm({ settings }: { settings: ShopSettings }) {
  const t = useTranslations('chat');
  const tc = useTranslations('common');
  const { form, onSubmit, isSubmitting } = useChatSettingsForm(settings);
  const { errors } = form.formState;
  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
      <Card title={t('channelsCard')}>
        <p className={styles.hint}>{t('channelsHint')}</p>
        <div className={styles.channels}>
          {settings.chatChannels.map((channel, index) => (
            <ChatChannelFields key={channel.app} form={form} app={channel.app} index={index} />
          ))}
        </div>
      </Card>
      <Card title={t('secondAppsCard')}>
        <SecondAppFields form={form} />
      </Card>
      <Card title={t('reviewCard')}>
        <TextField
          label={t('reviewUrl')}
          hint={t('reviewHint')}
          type="url"
          inputMode="url"
          autoComplete="off"
          error={errors.googleReviewUrl?.message}
          {...form.register('googleReviewUrl')}
        />
      </Card>
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {tc('save')}
        </Button>
      </div>
    </form>
  );
}
