import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { useUsers } from '../../model/use-users';

export function useUsersPage() {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const query = useUsers();
  return {
    users: query.data?.data,
    isLoading: query.isPending,
    errorText: query.isError ? errorMessage(t, query.error) : null,
    retry: () => void query.refetch(),
    /** Date and time in the shop's time zone (set on the IntlProvider). */
    formatLastLogin: (iso: string) =>
      format.dateTime(new Date(iso), { dateStyle: 'short', timeStyle: 'short' }),
  };
}
