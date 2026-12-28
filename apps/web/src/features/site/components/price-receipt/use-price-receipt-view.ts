'use client';

import { useId, type CSSProperties } from 'react';
import type { MapFigureProps } from '~/components/map/map-view/map-figure';

/** A line of the receipt: what it is for and its price (or "FREE"), as the language writes it. */
export interface ReceiptLine {
  label: string;
  value: string;
}

/** A model on the receipt: its day price, then its longer plans' prices. */
export interface ReceiptModel {
  name: string;
  day: string;
  rows: readonly { label: string; price: string }[];
}

/** Frame 6's words and numbers, worked out on the server (use-price-receipt). */
export interface PriceReceiptProps {
  title: string;
  lead: string;
  /** The receipt's head, in capitals: the shop's name, the city and what the list is. */
  shopName: string;
  heading: string;
  /** At least one. */
  models: readonly ReceiptModel[];
  /** After each day price, in small print: what it is for ("/ day"). */
  perDay: string;
  /** The delivery rule; empty while the shop has none. */
  delivery: readonly ReceiptLine[];
  late: ReceiptLine;
  /** The receipt's foot, in capitals. */
  currency: string;
  thanks: string;
  /** The shop on a map; null without the shop's point or a free distance. */
  map:
    | (Omit<MapFigureProps, 'styles'> & {
        /** Beside the map: how far delivery is free by road, and what each km beyond costs. */
        note: string;
        farther: string;
      })
    | null;
  /** The link to every price and the delivery rule. */
  seePrices: string;
}

/** An entry of the receipt's list, with the number of its first line. */
interface ReceiptEntry extends ReceiptLine {
  line: number;
  rows: ReceiptModel['rows'];
  /** What the value is for, in small print after it; none after a fee. */
  unit?: string;
  /** A fee (delivery, late return), not a model's price. */
  fee: boolean;
}

/** The lines above the list (the shop's name, the heading) and under it (dong, barcode, thanks). */
const HEAD_LINES = 2;
const FOOT_LINES = 3;

/** The list's entries, the models then the fees, numbered in the order the receipt prints them. */
function numberedEntries({
  models,
  perDay,
  delivery,
  late,
}: Pick<PriceReceiptProps, 'models' | 'perDay' | 'delivery' | 'late'>): ReceiptEntry[] {
  const entries = [
    ...models.map(({ name, day, rows }) => ({
      label: name,
      value: day,
      unit: perDay,
      rows,
      fee: false,
    })),
    ...[...delivery, late].map((fee) => ({ ...fee, rows: [], fee: true })),
  ];
  return entries.map((entry, index) => ({
    ...entry,
    line: entries
      .slice(0, index)
      .reduce((line, before) => line + 1 + before.rows.length, HEAD_LINES),
  }));
}

/** The custom property that says which line of the receipt an element is on (the CSS module). */
const lineStyle = (line: number) => ({ '--line': line }) as CSSProperties;

/**
 * What frame 6's view needs besides its props: the title's id, the receipt's entries, and the
 * number of each line and of all of them, by which the lines print one after another.
 */
export function usePriceReceiptView(props: PriceReceiptProps) {
  const titleId = useId();
  const entries = numberedEntries(props);
  const last = entries[entries.length - 1];
  const foot = last === undefined ? HEAD_LINES : last.line + 1;
  return {
    titleId,
    entries,
    foot,
    lineStyle,
    receiptStyle: { '--lines': foot + FOOT_LINES } as CSSProperties,
  };
}
