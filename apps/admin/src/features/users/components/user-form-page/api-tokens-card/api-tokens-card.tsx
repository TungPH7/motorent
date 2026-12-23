import type { UserSummary } from '@motorent/contracts/users';
import { useTranslations } from 'use-intl';
import { Badge } from '~/components/ui/badge/badge';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import styles from './api-tokens-card.module.css';
import { CreateTokenDialog } from './create-token-dialog';
import { RevokeTokenDialog } from './revoke-token-dialog';
import { useApiTokensCard } from './use-api-tokens-card';

/** The owner's list of a writer's API tokens: create one, revoke one. */
export function ApiTokensCard({ user }: { user: UserSummary }) {
  const t = useTranslations('users.apiTokens');
  const card = useApiTokensCard(user.id);
  return (
    <Card
      title={t('title')}
      actions={
        <Button variant="accent" size="sm" type="button" onClick={card.openCreate}>
          {t('create')}
        </Button>
      }
    >
      {card.isLoading && <p role="status">{t('loading')}</p>}
      {card.isError && <p role="alert">{t('loadError')}</p>}
      {!card.isLoading && !card.isError && card.tokens.length === 0 && (
        <p className={styles.empty}>{t('empty')}</p>
      )}
      <ul className={styles.list}>
        {card.tokens.map((token) => (
          <li key={token.id} className={styles.row}>
            <span className={styles.name}>{token.name}</span>
            <code className={styles.prefix}>{`${token.prefix}…`}</code>
            <span className={styles.meta}>
              {t('createdAt', { time: card.formatTime(token.createdAt) })}
            </span>
            <span className={styles.meta}>
              {token.lastUsedAt === null
                ? t('neverUsed')
                : t('lastUsed', { time: card.formatTime(token.lastUsedAt) })}
            </span>
            {token.revokedAt === null ? (
              <Button
                variant="danger"
                size="sm"
                type="button"
                aria-label={t('revokeOf', { name: token.name })}
                onClick={() => card.askRevoke(token)}
              >
                {t('revoke')}
              </Button>
            ) : (
              <Badge tone="bad">{t('revoked')}</Badge>
            )}
          </li>
        ))}
      </ul>
      {card.creating && <CreateTokenDialog userId={user.id} onClose={card.closeCreate} />}
      {card.revoking && (
        <RevokeTokenDialog userId={user.id} token={card.revoking} onClose={card.closeRevoke} />
      )}
    </Card>
  );
}
