import { auditLogPageSchema, type AuditLogPage } from '@motorent/contracts/audit';
import { apiFetch } from '~/lib/http/api-client';

/** The filters of the log, as the api names them. */
export const AUDIT_FILTER_KEYS = [
  'actorId',
  'entityType',
  'entityId',
  'action',
  'from',
  'to',
] as const;
export type AuditFilters = Partial<Record<(typeof AUDIT_FILTER_KEYS)[number], string>>;

/** Nhật ký (ADM-AUDIT01, owner): the log, a page at a time. */
export const auditApi = {
  page: (filters: AuditFilters, before: string | undefined): Promise<AuditLogPage> => {
    const query = new URLSearchParams();
    for (const key of AUDIT_FILTER_KEYS) {
      const value = filters[key];
      if (value !== undefined && value !== '') query.set(key, value);
    }
    if (before !== undefined) query.set('before', before);
    return apiFetch(`/audit-logs?${query.toString()}`, { schema: auditLogPageSchema });
  },
};
