import type { Contract } from '@motorent/contracts/contracts';
import { MessageCircle } from 'lucide-react';
import { useTranslations } from 'use-intl';
import { ExternalButtonLink } from '~/components/ui/button/external-button-link';
import styles from './review-request.module.css';
import { useReviewRequest } from './use-review-request';

/** "Xin đánh giá qua WhatsApp": opens the guest's chat with the request ready to send. */
export function ReviewRequest({ contract }: { contract: Contract }) {
  const t = useTranslations('contracts.page');
  const href = useReviewRequest(contract);
  if (href === null) return null;
  return (
    <div className={styles.request}>
      <ExternalButtonLink variant="ghost" size="sm" href={href}>
        <MessageCircle aria-hidden="true" className={styles.icon} />
        {t('askReview')}
      </ExternalButtonLink>
      <p className={styles.hint}>{t('askReviewHint')}</p>
    </div>
  );
}
