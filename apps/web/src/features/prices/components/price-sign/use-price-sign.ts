'use client';

import { PRICE_DAYS_START, totalForDays } from '~/lib/prices/price-days';
import { leaves } from '~/lib/prices/price-leaves';
import { priceNote } from '~/lib/prices/price-note';
import { rowText } from '~/lib/prices/row-text';
import { useChosenDays } from '../price-days/price-days-provider';
import type { PriceRowView, PriceSignView } from '../price-page/price-view';

/** What the sign shows for the days chosen: every sum by the contracts' price rule. */
export function usePriceSign({ rows, leafCount, estimate, words }: PriceSignView) {
  const days = useChosenDays();
  const digits = ({ plan }: PriceRowView, count: number) => {
    const total = totalForDays(plan, count);
    return total === null ? blankLeaves(leafCount) : leaves(total, leafCount);
  };
  const text = (row: PriceRowView, count: number) =>
    count === PRICE_DAYS_START
      ? row.start
      : rowText(row.fullName, totalForDays(row.plan, count), count, words.row, estimate);
  return {
    days,
    note: priceNote(
      rows.map(({ plan }) => plan),
      days.days,
    )?.key,
    rows: rows.map((row) => ({
      row,
      digits: digits(row, days.days),
      from: digits(row, days.from),
      line: text(row, days.days).line,
      sentence: text(row, days.spokenDays).sentence,
    })),
  };
}

function blankLeaves(count: number): string[] {
  return Array<string>(count).fill('');
}
