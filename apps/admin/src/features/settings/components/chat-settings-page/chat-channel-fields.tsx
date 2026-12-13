import type { ChatApp } from '@motorent/contracts/chat';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { TextField } from '~/components/ui/text-field/text-field';
import type { ChatSettingsForm } from '../../model/use-chat-settings-form';
import styles from './chat-settings-page.module.css';
import { WechatQr } from './wechat-qr';

export interface ChatChannelFieldsProps {
  form: ChatSettingsForm;
  app: ChatApp;
  index: number;
}

/** One app: its switch and its number or id; WeChat also keeps its QR code. */
export function ChatChannelFields({ form, app, index }: ChatChannelFieldsProps) {
  const t = useTranslations('chat');
  const name = t(`apps.${app}`);
  const error = form.formState.errors.chatChannels?.[index]?.handle?.message;
  return (
    <fieldset className={styles.channel}>
      <legend className={styles.app}>{name}</legend>
      <Controller
        control={form.control}
        name={`chatChannels.${index}.enabled`}
        render={({ field }) => (
          <SwitchField
            label={t('enable', { app: name })}
            name={field.name}
            ref={field.ref}
            checked={field.value}
            onBlur={field.onBlur}
            onChange={(event) => field.onChange(event.target.checked)}
          />
        )}
      />
      <TextField
        label={t(`handleLabels.${app}`)}
        hint={t(`handleHints.${app}`)}
        autoComplete="off"
        spellCheck={false}
        error={error}
        {...form.register(`chatChannels.${index}.handle`)}
      />
      {app === 'WECHAT' && <WechatQr />}
    </fieldset>
  );
}
