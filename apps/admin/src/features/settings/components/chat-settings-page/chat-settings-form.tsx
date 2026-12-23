import type { ShopSettings } from '@motorent/contracts/settings';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { NumberField } from '~/components/ui/number-field/number-field';
import { TextField } from '~/components/ui/text-field/text-field';
import { useChatSettingsForm } from '../../model/use-chat-settings-form';
import { ChatChannelFields } from './chat-channel-fields';
import { SecondAppFields } from './second-app-fields';
import styles from './chat-settings-page.module.css';

/** Two decimals are typed so that a score like 4,85 is shown and flagged, not silently cut. */
const GOOGLE_STARS_TYPED_DECIMALS = 2;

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
        <div className={styles.rating}>
          <Controller
            control={form.control}
            name="googleStars"
            render={({ field, fieldState }) => (
              <NumberField
                label={t('googleStars')}
                hint={t('googleStarsHint')}
                fractionDigits={GOOGLE_STARS_TYPED_DECIMALS}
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
            name="googleReviewCount"
            render={({ field, fieldState }) => (
              <NumberField
                label={t('googleReviewCount')}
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
      <div className={styles.actions}>
        <Button variant="accent" type="submit" loading={isSubmitting}>
          {tc('save')}
        </Button>
      </div>
    </form>
  );
}
