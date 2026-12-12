import { useTranslations } from 'use-intl';
import { Badge } from '~/components/ui/badge/badge';
import { Button } from '~/components/ui/button/button';
import styles from './closings-list.module.css';
import { useClosingsList } from './use-closings-list';

/** The closings handed in; the owner confirms each when the money is in hand. */
export function ClosingsList({ isOwner }: { isOwner: boolean }) {
  const t = useTranslations('cash');
  const tc = useTranslations('common');
  const list = useClosingsList();
  if (list.isLoading) return <p role="status">{tc('loading')}</p>;
  if (list.closings.length === 0) return <p className={styles.muted}>{t('noClosings')}</p>;
  return (
    <ul className={styles.list}>
      {list.closings.map((closing) => (
        <li key={closing.id} className={styles.row}>
          <span className={styles.main}>
            <span className={styles.name}>{closing.user.displayName}</span>
            <span>
              {t('closingLine', {
                when: list.when(closing.submittedAt),
                counted: tc('vnd', { amount: closing.countedVnd }),
              })}
            </span>
            <span>
              {closing.receivedFromOwnerVnd === 0
                ? t('expectedLine', { expected: list.vnd(closing.figures.expectedVnd) })
                : t('heldLine', {
                    held: list.vnd(closing.figures.expectedVnd + closing.receivedFromOwnerVnd),
                    expected: list.vnd(closing.figures.expectedVnd),
                    fromOwner: list.vnd(closing.receivedFromOwnerVnd),
                  })}
            </span>
            {closing.figures.foreignCash.map((cash) => (
              <span key={cash.currency}>{list.foreign(cash)}</span>
            ))}
            {closing.closedBy.id !== closing.user.id && (
              <span className={styles.muted}>
                {t('closedBy', { name: closing.closedBy.displayName })}
              </span>
            )}
            {closing.differenceVnd !== 0 && (
              <span className={styles.differs}>
                {t('difference', { amount: tc('vnd', { amount: closing.differenceVnd }) })}
              </span>
            )}
            {closing.note !== '' && <span className={styles.muted}>{closing.note}</span>}
          </span>
          {closing.confirmedAt === null ? (
            isOwner ? (
              <Button
                variant="accent"
                size="sm"
                loading={list.confirmingId === closing.id}
                onClick={() => list.confirm(closing.id)}
              >
                {t('confirm')}
              </Button>
            ) : (
              <Badge tone="warn">{t('waiting')}</Badge>
            )
          ) : (
            <Badge tone="good">{t('confirmed')}</Badge>
          )}
        </li>
      ))}
    </ul>
  );
}
