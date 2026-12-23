import type { ApiToken } from '@motorent/contracts/api-tokens';
import { useState } from 'react';
import { useFormatter } from 'use-intl';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { useApiTokens } from '~/lib/users/api-tokens-query';

/** The writer's tokens, and which dialog is open over them. */
export function useApiTokensCard(userId: string) {
  const query = useApiTokens(userId);
  const format = useFormatter();
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState<ApiToken | null>(null);
  return {
    tokens: query.data?.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    creating,
    openCreate: () => setCreating(true),
    closeCreate: () => setCreating(false),
    revoking,
    askRevoke: (token: ApiToken) => setRevoking(token),
    closeRevoke: () => setRevoking(null),
    /** Date and time on the shop's clock (the time zone is set on the IntlProvider). */
    formatTime: (iso: string) => format.dateTime(new Date(iso), SHORT_DATE_TIME),
  };
}
