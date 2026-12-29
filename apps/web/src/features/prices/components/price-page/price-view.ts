import {
  MONTH_TIER_FROM_DAYS,
  WEEK_TIER_FROM_DAYS,
  type RatePlan,
} from '@motorent/contracts/pricing';
import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import type { useTranslations } from 'next-intl';
import { wordmarkUnits } from '~/components/layout/shop-wordmark/wordmark-units';
import type { Locale } from '~/config/i18n';
import { posterOrder, type PosterPalette } from '~/lib/bikes/poster-order';
import { shortName } from '~/lib/bikes/short-name';
import { siteChatButtons } from '~/lib/chat/site-chat-buttons';
import type { EstimateFormat } from '~/lib/format/estimate-text';
import { estimateFormat } from '~/lib/format/money';
import { dayText, type DayText } from '~/lib/prices/day-text';
import {
  PRICE_DAY_PRESETS,
  PRICE_DAYS_MAX,
  PRICE_DAYS_MIN,
  PRICE_DAYS_START,
  totalForDays,
} from '~/lib/prices/price-days';
import { leafCount } from '~/lib/prices/price-leaves';
import { priceNote, type PriceNote } from '~/lib/prices/price-note';
import { ROW_VALUES, rowText, type RowText, type RowWords } from '~/lib/prices/row-text';
import type { DayPickerProps } from '../day-picker/day-picker';
import type { SignContact } from '../sign-message/sign-message';

/** A model's name on a row breaks in two from this many letters. */
const NAME_ONE_LINE_UNITS = 7;

export interface PriceRowView {
  slug: string;
  /** "VinFast"; empty for a name of one word. */
  brand: string;
  /** "Evo". */
  name: string;
  fullName: string;
  /** How wide the name runs, in letters (`wordmarkUnits`). */
  nameUnits: number;
  palette: PosterPalette;
  plan: RatePlan;
  /** Whether the row ever has a small line: it keeps its place on the days it has none. */
  hasLine: boolean;
  /** What the row says at first, written by the server: a browser may format money its own way. */
  start: RowText;
}

export type NoteKey = NonNullable<PriceNote>['key'];

/** Everything the sign needs in the browser, as plain data: words written, prices to count with. */
export interface PriceSignView {
  rows: PriceRowView[];
  leafCount: number;
  estimate: EstimateFormat | null;
  presets: DayPickerProps['presets'];
  words: DayPickerProps['words'] & { totalFor: DayText; row: RowWords };
  /** The lines beside the title that come up between 1 and 90 days. */
  notes: Partial<Record<NoteKey, string>>;
}

type SignTranslator = ReturnType<typeof useTranslations<'priceSign'>>;

export interface PriceViewContext {
  locale: Locale;
  site: PublicSite;
  now: Date;
  t: SignTranslator;
}

/** The page's bikes in the order and the colours of the bikes page, with all the sign's words. */
export function priceSignView(
  models: readonly PublicBikeModel[],
  { locale, site, now, t }: PriceViewContext,
): PriceSignView {
  const estimate = estimateFormat(locale, site.rates, now);
  const row: RowWords = {
    total: dayText((n) => t('total', { ...ROW_VALUES, n })),
    totalEstimate: dayText((n) => t('totalEstimate', { ...ROW_VALUES, n })),
    askTotal: dayText((n) => t('askTotal', { ...ROW_VALUES, n })),
    ask: t('ask'),
  };
  return {
    rows: posterOrder(models).map(({ model, palette }) => {
      const { slug, name: fullName, dayVnd, weekVnd, monthVnd, hourVnd } = model;
      const plan = { dayVnd, weekVnd, monthVnd, hourVnd };
      const name = shortName(fullName);
      return {
        slug,
        brand: fullName.trim().slice(0, -name.length).trim(),
        name,
        fullName,
        nameUnits: wordmarkUnits(name, NAME_ONE_LINE_UNITS),
        palette,
        plan,
        hasLine: estimate !== null || everyDay().some((days) => totalForDays(plan, days) === null),
        start: rowText(
          fullName,
          totalForDays(plan, PRICE_DAYS_START),
          PRICE_DAYS_START,
          row,
          estimate,
        ),
      };
    }),
    leafCount: leafCount(models),
    estimate,
    presets: PRICE_DAY_PRESETS.map((days) => ({ days, label: t('days', { n: days }) })),
    words: {
      question: t('question'),
      less: t('less'),
      more: t('more'),
      days: dayText((n) => t('days', { n })),
      before: t('before'),
      after: dayText((n) => t('after', { n })),
      totalFor: dayText((n) => t('totalFor', { n })),
      row,
    },
    notes: notes(models, t),
  };
}

function everyDay(): number[] {
  return Array.from(
    { length: PRICE_DAYS_MAX - PRICE_DAYS_MIN + 1 },
    (_, index) => PRICE_DAYS_MIN + index,
  );
}

function notes(models: readonly PublicBikeModel[], t: SignTranslator): PriceSignView['notes'] {
  return Object.fromEntries(
    everyDay().flatMap((days) => {
      const note = priceNote(models, days);
      return note ? [[note.key, noteText(note, t)] as const] : [];
    }),
  );
}

function noteText(note: NonNullable<PriceNote>, t: SignTranslator): string {
  switch (note.key) {
    case 'weekCap':
      return t('note.cap', { n: note.days, count: WEEK_TIER_FROM_DAYS });
    case 'monthCap':
      return t('note.cap', { n: note.days, count: MONTH_TIER_FROM_DAYS });
    case 'monthRate':
      return t('note.monthRate');
    case 'ask':
      return t('note.ask', { n: PRICE_DAYS_MAX });
  }
}

export interface ContactWords {
  /** On the button: "Message us about 4 days". */
  label: (days: number) => string;
  /** Ready in the chat, in an app that takes a text. */
  prefill: (days: number) => string;
  call: string;
}

/** The shop's first chat app, as the chat dock has it; its phone without one; null without either. */
export function signContact(
  site: PublicSite,
  locale: Locale,
  { label, prefill, call }: ContactWords,
): SignContact | null {
  const buttons = (days: number) => siteChatButtons(site, locale, prefill(days));
  const { main, wechat, call: phone } = buttons(PRICE_DAYS_START);
  const [first] = main;
  if (first) {
    return {
      kind: 'chat',
      app: first.app,
      href: first.href === null ? null : dayText((days) => buttons(days).main[0]?.href ?? ''),
      label: dayText(label),
      wechat: first.href === null ? wechat : null,
    };
  }
  return phone === null ? null : { kind: 'call', href: phone, label: call };
}
