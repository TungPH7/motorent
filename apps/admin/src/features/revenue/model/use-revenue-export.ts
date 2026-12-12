import { useState } from 'react';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { toCsv } from '~/lib/csv/csv';
import { downloadCsv } from '~/lib/csv/download-csv';
import { errorMessage } from '~/lib/http/error-message';
import { toShopInput } from '~/lib/time/shop-time';
import { revenueApi, type RevenueRange } from '../api/revenue-api';

/** A time in a CSV: the shop's clock, as `YYYY-MM-DD HH:mm`, which spreadsheets read as a date. */
const csvTime = (iso: string) => toShopInput(iso).replace('T', ' ');

/** The two CSV exports of a period: its payments, and its discounts, surcharges and give-backs. */
export function useRevenueExport(range: RevenueRange | null, period: string) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const run = async (work: (range: RevenueRange) => Promise<void>) => {
    if (range === null) return;
    setBusy(true);
    try {
      await work(range);
    } catch (error) {
      toast.show(errorMessage(t, error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const exportPayments = () =>
    run(async ({ from, to }) => {
      const { data } = await revenueApi.payments({ from, to });
      const csv = toCsv(
        [
          t('revenue.csv.time'),
          t('revenue.csv.paperNumber'),
          t('revenue.csv.customer'),
          t('revenue.csv.plate'),
          t('revenue.csv.category'),
          t('revenue.csv.method'),
          t('revenue.csv.amount'),
          t('revenue.csv.foreignCurrency'),
          t('revenue.csv.foreignAmount'),
          t('revenue.csv.staff'),
          t('revenue.csv.note'),
        ],
        data.map((row) => [
          csvTime(row.receivedAt),
          row.contract.paperNumber,
          row.customer.fullName,
          row.vehicle.plate,
          t(`contracts.categories.${row.category}`),
          t(`contracts.ledgerMethods.${row.method}`),
          row.amountVnd,
          row.foreignCurrency,
          row.foreignAmount,
          row.receivedBy.displayName,
          row.note,
        ]),
      );
      downloadCsv(t('revenue.csv.paymentsFile', { period }), csv);
    });

  const exportAdjustments = () =>
    run(async ({ from, to }) => {
      const { data } = await revenueApi.adjustments({ from, to });
      const csv = toCsv(
        [
          t('revenue.csv.time'),
          t('revenue.csv.paperNumber'),
          t('revenue.csv.customer'),
          t('revenue.csv.kind'),
          t('revenue.csv.category'),
          t('revenue.csv.amount'),
          t('revenue.csv.reason'),
          t('revenue.csv.staff'),
        ],
        data.map((row) => [
          csvTime(row.at),
          row.contract.paperNumber,
          row.customer.fullName,
          t(`revenue.kinds.${row.kind}`),
          t(`contracts.categories.${row.line}`),
          row.amountVnd,
          row.reason,
          row.by.displayName,
        ]),
      );
      downloadCsv(t('revenue.csv.adjustmentsFile', { period }), csv);
    });

  return {
    busy,
    exportPayments: () => void exportPayments(),
    exportAdjustments: () => void exportAdjustments(),
  };
}
