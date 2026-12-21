import type { SiteLocale } from '@motorent/contracts/locales';
import { useState } from 'react';
import { useFormatter } from 'use-intl';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { useVersions } from '../../model/use-versions';

export interface VersionsDialogArgs {
  open: boolean;
  onClose: () => void;
  articleId: string;
  locale: SiteLocale;
  onRestore: (number: number) => Promise<boolean>;
}

/** The versions of a tab, and the version the owner is being asked about. */
export function useVersionsDialog({
  open,
  onClose,
  articleId,
  locale,
  onRestore,
}: VersionsDialogArgs) {
  const format = useFormatter();
  const query = useVersions(articleId, locale, open);
  const [confirming, setConfirming] = useState<number | null>(null);

  const close = () => {
    setConfirming(null);
    onClose();
  };

  return {
    query,
    confirming,
    ask: setConfirming,
    stopAsking: () => setConfirming(null),
    close,
    /** The shop's clock, in the admin's usual date and time. */
    publishedAt: (iso: string) => format.dateTime(new Date(iso), SHORT_DATE_TIME),
    /** Asks the page to restore; the dialog closes only when that worked. */
    confirm: async () => {
      if (confirming === null) return;
      const restored = await onRestore(confirming);
      setConfirming(null);
      if (restored) onClose();
    },
  };
}
