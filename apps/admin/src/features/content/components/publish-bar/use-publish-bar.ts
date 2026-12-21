import { useState } from 'react';
import { useSession } from '~/features/auth/model/use-session';

/** Who sees which controls, and which of the bar's dialogs is open. */
export function usePublishBar() {
  const { user } = useSession();
  const [asking, setAsking] = useState<'unpublish' | 'versions' | null>(null);
  return {
    isOwner: user?.role === 'OWNER',
    /** A signed-in user who may write but not publish. */
    isWriter: user !== null && user.role !== 'OWNER',
    asking,
    ask: setAsking,
    close: () => setAsking(null),
  };
}
