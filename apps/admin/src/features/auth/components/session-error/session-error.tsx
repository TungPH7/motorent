import { CloudOff } from 'lucide-react';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import styles from './session-error.module.css';

export interface SessionErrorProps {
  error: Error;
  onRetry: () => void;
  isRetrying: boolean;
}

/** The session could not be loaded (offline, server restarting): say why and offer a retry. */
export function SessionError({ error, onRetry, isRetrying }: SessionErrorProps) {
  const t = useTranslations('common');
  const tDynamic = useDynamicTranslations();
  return (
    <section role="alert" className={styles.panel}>
      <CloudOff aria-hidden="true" className={styles.icon} />
      <p>{errorMessage(tDynamic, error)}</p>
      <Button variant="accent" onClick={onRetry} loading={isRetrying}>
        {t('retry')}
      </Button>
    </section>
  );
}
