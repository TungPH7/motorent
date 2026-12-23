import type { ApiToken } from '@motorent/contracts/api-tokens';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Dialog } from '~/components/ui/dialog/dialog';
import styles from './api-tokens-card.module.css';
import { useRevokeTokenDialog } from './use-revoke-token-dialog';

export interface RevokeTokenDialogProps {
  userId: string;
  token: ApiToken;
  onClose: () => void;
}

/** Asks before revoking: the agent using the token is turned away at once. */
export function RevokeTokenDialog({ userId, token, onClose }: RevokeTokenDialogProps) {
  const t = useTranslations('users.apiTokens');
  const { confirm, isRevoking } = useRevokeTokenDialog(userId, token, onClose);
  return (
    <Dialog open onClose={onClose} title={t('revokeTitle')}>
      <div className={styles.form}>
        <p className={styles.body}>{t('revokeBody', { name: token.name })}</p>
        <div className={styles.actions}>
          <Button variant="ghost" type="button" onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button
            variant="danger"
            type="button"
            loading={isRevoking}
            onClick={() => void confirm()}
          >
            {t('revoke')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
