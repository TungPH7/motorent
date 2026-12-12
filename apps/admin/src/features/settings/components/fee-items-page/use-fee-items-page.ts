import type { FeeItem } from '@motorent/contracts/fee-items';
import { useState } from 'react';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { useActiveToggle } from '~/lib/query/use-active-toggle';
import { feeItemsApi } from '../../api/fee-items-api';
import { useFeeItems } from '../../model/use-fee-item-forms';
import { FEE_ITEMS_QUERY_KEY } from '~/lib/settings/settings-query';

export function useFeeItemsPage() {
  const t = useDynamicTranslations();
  const query = useFeeItems();
  const [editingId, setEditingId] = useState<string | null>(null);
  const active = useActiveToggle<FeeItem>(FEE_ITEMS_QUERY_KEY, (item, isActive) =>
    feeItemsApi.update(item.id, { name: item.name, amountVnd: item.amountVnd, isActive }),
  );
  return {
    items: query.data?.data,
    isLoading: query.isPending,
    errorText: query.isError ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
    active,
    editingId,
    startEditing: setEditingId,
    stopEditing: () => setEditingId(null),
  };
}
