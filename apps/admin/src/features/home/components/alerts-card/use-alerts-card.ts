import type { Alert } from '@motorent/contracts/alerts';
import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { useAlerts } from '../../model/home-query';

/** One alert as the card shows it: a sentence, and where it is dealt with. */
export interface AlertLine {
  alert: Alert;
  text: string;
  href: string | null;
  /** A km mismatch the owner can mark as seen, by the subject it names. */
  seenSubject: string | null;
}

/** The alerts of the signed-in person, worded; the api decides who sees which (§6.3.4). */
export function useAlertsCard(isOwner: boolean) {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const query = useAlerts();
  const when = (iso: string) => format.dateTime(new Date(iso), SHORT_DATE_TIME);
  const vnd = (amount: number) => t('common.vnd', { amount });

  const lineOf = (alert: Alert): AlertLine => {
    switch (alert.kind) {
      case 'PHOTOS_MISSING':
        return {
          alert,
          text: t('home.alerts.PHOTOS_MISSING', {
            number: alert.contract.paperNumber,
            count: alert.missingKinds.length,
            occasion: alert.occasion,
          }),
          href: `/contracts/${alert.contract.id}`,
          seenSubject: null,
        };
      case 'ODOMETER_MISMATCH':
        return {
          alert,
          text: t('home.alerts.ODOMETER_MISMATCH', {
            occasion: alert.occasion,
            number: alert.contract.paperNumber,
            plate: alert.plate,
            recorded: alert.recordedKm,
            entered: alert.enteredKm,
          }),
          href: `/contracts/${alert.contract.id}`,
          seenSubject: isOwner ? alert.subjectId : null,
        };
      case 'PAPER_NUMBER_MISSING':
        return {
          alert,
          text: t('home.alerts.PAPER_NUMBER_MISSING', {
            book: alert.book.prefix === '' ? t('home.alerts.noPrefix') : alert.book.prefix,
            numbers: alert.numbers.join(', '),
            more: alert.count - alert.numbers.length,
          }),
          href: '/settings/books',
          seenSubject: null,
        };
      case 'CASH_NOT_CLOSED':
        return {
          alert,
          text: t('home.alerts.CASH_NOT_CLOSED', {
            name: alert.user.displayName,
            since: when(alert.since),
          }),
          href: '/cash',
          seenSubject: null,
        };
      case 'CASH_TO_CONFIRM': {
        const base = t('home.alerts.CASH_TO_CONFIRM', {
          name: alert.user.displayName,
          counted: vnd(alert.countedVnd),
        });
        return {
          alert,
          text:
            alert.differenceVnd === 0
              ? base
              : `${base} ${t('home.alerts.differs', { difference: vnd(alert.differenceVnd) })}`,
          href: '/cash',
          seenSubject: null,
        };
      }
      case 'BACKUP_STALE':
        return {
          alert,
          text:
            alert.lastAt === null
              ? t('home.alerts.BACKUP_NONE')
              : t('home.alerts.BACKUP_STALE', { since: when(alert.lastAt) }),
          href: null,
          seenSubject: null,
        };
    }
  };

  return {
    lines: (query.data?.data ?? []).map(lineOf),
    isLoading: query.isPending,
    /**
     * A failed load is said, never taken for "nothing to do"; a failed refresh keeps the alerts it
     * has (they are still the best answer) and tries again on its own.
     */
    failed: query.isError && query.data === undefined,
    retry: () => void query.refetch(),
  };
}
