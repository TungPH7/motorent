import { useSearchParams } from 'next/navigation';
import { BIKE_QUERY } from '~/config/routes';
import type { ChatButtons } from '~/lib/chat/chat-buttons';
import { withMessage } from '~/lib/chat/with-message';

export interface BikeButtons {
  /** With the message that names the model. */
  buttons: ChatButtons;
  prefill: string;
  /** Each bike's own message, by its plate. */
  bikeMessages: Readonly<Record<string, string>>;
}

/**
 * The buttons that ask for the bike in the page's address, which follows a guest's pick. The server
 * has the query too (every page is rendered on request), so its links are the browser's.
 */
export function useBikeButtons({ buttons, prefill, bikeMessages }: BikeButtons): ChatButtons {
  const bike = useSearchParams().get(BIKE_QUERY);
  const message =
    bike !== null && Object.hasOwn(bikeMessages, bike) ? bikeMessages[bike] : undefined;
  return message === undefined ? buttons : withMessage(buttons, prefill, message);
}
