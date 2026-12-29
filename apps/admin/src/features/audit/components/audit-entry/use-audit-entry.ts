import type { AuditLogEntry } from '@motorent/contracts/audit';
import { useState } from 'react';
import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';

/** The record's page, for the kinds of record that have one. */
const ENTITY_PATHS: Partial<Record<AuditLogEntry['entityType'], string>> = {
  Contract: '/contracts',
  Customer: '/customers',
  Hold: '/holds',
  Vehicle: '/fleet/vehicles',
  BikeModel: '/fleet/models',
  User: '/users',
};

/**
 * Bookkeeping every record carries, never what a person changed; and the contract a payment or an
 * addendum belongs to, which the row already names.
 */
const HIDDEN_FIELDS = new Set(['id', 'createdAt', 'updatedAt', 'requestId', 'contractId']);
/** Fields whose values are codes from a fixed list, shown in the shop's words (`audit.values`). */
const CODE_FIELDS = new Set([
  'status',
  'method',
  'category',
  'kind',
  'role',
  'type',
  'technicalStatus',
  'purchaseCondition',
  'documentType',
  'licenseClass',
  'islandLandmark',
  'depositRefundMethod',
  'ownerType',
  'color',
  'topic',
]);
/** Numbers that name something rather than count it, written without thousands marks. */
const PLAIN_NUMBER_FIELDS = new Set(['modelYear']);
/** A moment as the api writes it (ISO, UTC). */
const ISO_MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/;
/** How deep an object's fields are spelled out; deeper ones are only counted. */
const MAX_DEPTH = 2;

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const asFields = (value: unknown): Fields => (isFields(value) ? value : {});
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** One changed field: a line, and for an object the lines of its own fields. */
export interface ChangeLine {
  key: string;
  text: string;
  details: ChangeLine[];
}

/** One row of the log; opened, the fields that changed, old → new, in the shop's words. */
export function useAuditEntry(entry: AuditLogEntry) {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const [open, setOpen] = useState(false);

  const fieldLabel = (key: string) => {
    if (t.has(`audit.fields.${key}`)) return t(`audit.fields.${key}`);
    return t.has(`audit.values.${key}`) ? t(`audit.values.${key}`) : key;
  };
  /** A plain value: its clock for moments, yes or no, grouped numbers, codes in words. */
  const show = (key: string, value: unknown): string => {
    if (value === undefined || value === null || value === '') return '—';
    if (typeof value === 'boolean') return t(value ? 'audit.yes' : 'audit.no');
    if (typeof value === 'number') {
      return PLAIN_NUMBER_FIELDS.has(key) ? String(value) : format.number(value);
    }
    if (typeof value === 'string') {
      if (ISO_MOMENT.test(value)) return format.dateTime(new Date(value), SHORT_DATE_TIME);
      return CODE_FIELDS.has(key) && t.has(`audit.values.${value}`)
        ? t(`audit.values.${value}`)
        : value;
    }
    if (Array.isArray(value)) {
      return value.every((item) => !isFields(item) && !Array.isArray(item))
        ? format.list(value.map((item) => show(key, item)))
        : t('audit.items', { count: value.length });
    }
    return t('audit.items', { count: Object.keys(asFields(value)).length });
  };
  const linesOf = (before: Fields | null, after: Fields, depth: number): ChangeLine[] =>
    [...new Set([...Object.keys(before ?? {}), ...Object.keys(after)])]
      .filter((key) => !HIDDEN_FIELDS.has(key) && !same(before?.[key], after[key]))
      .map((key) => {
        const old = before?.[key];
        const next = after[key];
        const field = fieldLabel(key);
        if ((isFields(old) || isFields(next)) && depth < MAX_DEPTH) {
          const details = linesOf(isFields(old) ? old : null, asFields(next), depth + 1);
          return { key, text: field, details };
        }
        const text =
          before === null
            ? t('audit.setLine', { field, value: show(key, next) })
            : t('audit.changeLine', { field, before: show(key, old), after: show(key, next) });
        return { key, text, details: [] };
      });

  const base = ENTITY_PATHS[entry.entityType];
  return {
    open,
    toggle: () => setOpen((value) => !value),
    byLine: t('audit.byLine', {
      actor: entry.actor.displayName,
      when: format.dateTime(new Date(entry.createdAt), SHORT_DATE_TIME),
    }),
    action: t(`audit.actions.${entry.action}`),
    entity: t(`audit.entities.${entry.entityType}`),
    /** The record's name; none for kinds of record without one (a book, a photo). */
    name: entry.label,
    href: base === undefined ? null : `${base}/${entry.entityId}`,
    changes: linesOf(
      entry.before === null ? null : asFields(entry.before),
      asFields(entry.after),
      1,
    ),
  };
}
