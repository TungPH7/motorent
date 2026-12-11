import { useFormatter } from 'use-intl';
import { useUsers } from '../../model/use-users';

export function useUsersPage() {
  const format = useFormatter();
  const query = useUsers();
  return {
    users: query.data?.data,
    isLoading: query.isPending,
    isError: query.isError,
    retry: () => void query.refetch(),
    /** Date and time in the shop's time zone (set on the IntlProvider). */
    formatLastLogin: (iso: string) =>
      format.dateTime(new Date(iso), { dateStyle: 'short', timeStyle: 'short' }),
  };
}
