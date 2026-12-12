import { useQuery } from '@tanstack/react-query';
import { homeApi } from '../api/home-api';

/** Hôm nay stays fresh while left open on the counter: every 5 minutes and on coming back. */
export const HOME_REFRESH_MS = 300_000;
export const ALERTS_KEY = ['alerts'] as const;
const TODAY_KEY = ['today'] as const;

export function useToday() {
  return useQuery({
    queryKey: TODAY_KEY,
    queryFn: homeApi.today,
    refetchInterval: HOME_REFRESH_MS,
    refetchOnWindowFocus: true,
  });
}

export function useAlerts() {
  return useQuery({
    queryKey: ALERTS_KEY,
    queryFn: homeApi.alerts,
    refetchInterval: HOME_REFRESH_MS,
    refetchOnWindowFocus: true,
  });
}
