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

const asRecord = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

/** A value as a short text: plain for strings and numbers, JSON for the rest. */
function show(value: unknown): string {
  if (value === undefined || value === null) return '—';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return JSON.stringify(value);
}

/** One row of the log; opened, the fields that changed, old → new. */
export function useAuditEntry(entry: AuditLogEntry) {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const [open, setOpen] = useState(false);
  const before = asRecord(entry.before);
  const after = asRecord(entry.after);
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]),
  );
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
