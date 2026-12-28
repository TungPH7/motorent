import { useEffect, useState } from 'react';
import { whenUserInteracts } from '~/lib/map/first-interaction';

/**
 * Whether the map may load: from the guest's first interaction on. A lab run or a bot never
 * interacts, so Google's map never weighs on its page load.
 */
export function useMapEmbed(): boolean {
  const [wanted, setWanted] = useState(false);
  useEffect(() => {
    let gone = false;
    void whenUserInteracts().then(() => {
      if (!gone) setWanted(true);
    });
    return () => {
      gone = true;
    };
  }, []);
  return wanted;
}
