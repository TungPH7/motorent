import { useQuery } from '@tanstack/react-query';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { settingsApi } from '~/lib/settings/settings-api';
import { SHOP_SETTINGS_QUERY_KEY } from '~/lib/settings/settings-query';

export function useSettingsPage() {
  const t = useDynamicTranslations();
  const query = useQuery({ queryKey: SHOP_SETTINGS_QUERY_KEY, queryFn: settingsApi.get });
  return {
    settings: query.data,
    isLoading: query.isPending,
    errorText: query.isError ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
  };
}
