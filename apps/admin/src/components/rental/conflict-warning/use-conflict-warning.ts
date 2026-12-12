import type { ScheduleConflict } from '@motorent/contracts/holds';
import { useFormatter, useTranslations } from 'use-intl';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';

/** One line per clash: whose hold or rental and when (shop time), or the vehicle's maintenance. */
export function useConflictWarning(conflicts: readonly ScheduleConflict[]) {
  const t = useTranslations('holds');
  const format = useFormatter();
  return conflicts.map((conflict) =>
    conflict.kind === 'MAINTENANCE'
      ? { key: 'maintenance', text: t('conflictMaintenance') }
      : {
          key: conflict.kind === 'HOLD' ? conflict.holdId : conflict.contractId,
          text: t(conflict.kind === 'HOLD' ? 'conflictHold' : 'conflictContract', {
            name: conflict.customerName,
            range: format.dateTimeRange(
              new Date(conflict.pickupAt),
              new Date(conflict.returnAt),
              SHORT_DATE_TIME,
            ),
          }),
        },
  );
}
