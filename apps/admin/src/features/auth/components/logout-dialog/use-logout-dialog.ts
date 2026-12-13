import { useState } from 'react';
import { countUnsentPhotos } from '~/lib/photos/photo-queue';
import { useLogout } from '../../model/use-logout';

/**
 * Signing out with photos still on the phone asks first: they wait there and go out when the same
 * person signs in again, never under the next person's name.
 */
export function useLogoutDialog(userId: string) {
  const logout = useLogout();
  const [count, setCount] = useState<number | null>(null);
  const request = async () => {
    const unsent = await countUnsentPhotos(userId);
    if (unsent === 0) logout();
    else setCount(unsent);
  };
  return {
    open: count !== null,
    count: count ?? 0,
    request: () => void request(),
    confirm: () => {
      setCount(null);
      logout();
    },
    cancel: () => setCount(null),
  };
}
