import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@motorent/contracts/audit';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { useUserOptions } from '~/lib/users/users-query';
import { AUDIT_FILTER_KEYS, auditApi, type AuditFilters } from '../../api/audit-api';

/** Nhật ký (ADM-AUDIT01): the filters live in the address bar, pages load on "Xem thêm". */
export function useAuditPage() {
  const t = useDynamicTranslations();
  const [params, setParams] = useSearchParams();
  const filters: AuditFilters = Object.fromEntries(
    AUDIT_FILTER_KEYS.flatMap((key) => {
      const value = params.get(key);
      return value === null || value === '' ? [] : [[key, value]];
    }),
  );
  const users = useUserOptions(true);
  const query = useInfiniteQuery({
    queryKey: ['audit', filters],
    queryFn: ({ pageParam }) => auditApi.page(filters, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  return {
    filters,
    setFilter: (key: (typeof AUDIT_FILTER_KEYS)[number], value: string) => {
      const next = new URLSearchParams(params);
      if (value === '') next.delete(key);
      else next.set(key, value);
      // A record named in the address bar goes with its kind.
      if (key === 'entityType') next.delete('entityId');
      setParams(next);
    },
    actors: (users.data?.data ?? []).map((user) => ({ id: user.id, name: user.displayName })),
    actions: AUDIT_ACTIONS.map((action) => ({
      value: action,
      label: t(`audit.actions.${action}`),
    })),
    entityTypes: AUDIT_ENTITY_TYPES.map((type) => ({
      value: type,
      label: t(`audit.entities.${type}`),
    })),
    entries: query.data?.pages.flatMap((page) => page.data) ?? [],
    isLoading: query.isPending,
    errorText: query.isError ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
    hasMore: query.hasNextPage,
    loadMore: () => void query.fetchNextPage(),
    isLoadingMore: query.isFetchingNextPage,
  };
}
