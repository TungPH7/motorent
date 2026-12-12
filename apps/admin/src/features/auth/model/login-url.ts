/** Query parameter of /login that says the session ran out mid-use. */
export const SESSION_EXPIRED_PARAM = 'expired';

/** /login?next=<path>, plus `expired=1` when the session ran out while the user was working. */
export function loginUrl(next: string, { expired = false }: { expired?: boolean } = {}): string {
  const params = new URLSearchParams({ next });
  if (expired) params.set(SESSION_EXPIRED_PARAM, '1');
  return `/login?${params.toString()}`;
}
