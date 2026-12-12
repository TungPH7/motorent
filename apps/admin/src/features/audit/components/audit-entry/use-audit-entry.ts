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

/** Bookkeeping every record carries: never what a person changed. */
const HIDDEN_FIELDS = new Set(['id', 'createdAt', 'updatedAt', 'requestId']);
/** A moment as the api writes it (ISO, UTC). */
const ISO_MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/;

const asRecord = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

/** One row of the log; opened, the fields that changed, old → new. */
export function useAuditEntry(entry: AuditLogEntry) {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const [open, setOpen] = useState(false);
  const before = asRecord(entry.before);
  const after = asRecord(entry.after);
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (key) => !HIDDEN_FIELDS.has(key) && JSON.stringify(before[key]) !== JSON.stringify(after[key]),
  );
  /** A value in the shop's words: its clock for moments, yes or no, grouped numbers. */
  const show = (value: unknown): string => {
    if (value === undefined || value === null || value === '') return '—';
    if (typeof value === 'boolean') return t(value ? 'audit.yes' : 'audit.no');
    if (typeof value === 'number') return format.number(value);
    if (typeof value === 'string') {
      return ISO_MOMENT.test(value) ? format.dateTime(new Date(value), SHORT_DATE_TIME) : value;
    }
    return JSON.stringify(value);
  };
  const fieldLabel = (key: string) =>
    t.has(`audit.fields.${key}`) ? t(`audit.fields.${key}`) : key;
  const base = ENTITY_PATHS[entry.entityType];
  return {
    open,
    toggle: () => setOpen((value) => !value),
    when: format.dateTime(new Date(entry.createdAt), SHORT_DATE_TIME),
    action: t(`audit.actions.${entry.action}`),
    entity: t(`audit.entities.${entry.entityType}`),
    href: base === undefined ? null : `${base}/${entry.entityId}`,
    changes: keys.map((key) =>
      entry.before === null
        ? `${fieldLabel(key)}: ${show(after[key])}`
        : `${fieldLabel(key)}: ${show(before[key])} → ${show(after[key])}`,
    ),
  };
}
