import { useQuery } from '@tanstack/react-query';
import { PUBLIC_SITE_REFETCH_INTERVAL_MS } from '~/config/app-config';
import { publicSiteApi } from './public-site-api';

export const PUBLIC_SITE_QUERY_KEY = ['public-site'] as const;

/** The public site (GET /public/site): the holiday theme running today, for any screen that shows it. */
export function usePublicSite() {
  return useQuery({
    queryKey: PUBLIC_SITE_QUERY_KEY,
    queryFn: publicSiteApi.get,
    refetchInterval: PUBLIC_SITE_REFETCH_INTERVAL_MS,
  });
}
