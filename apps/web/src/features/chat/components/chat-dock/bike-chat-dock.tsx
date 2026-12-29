'use client';

import { ChatDockView, type ChatDockViewProps } from './chat-dock-view';
import { useBikeButtons, type BikeButtons } from './use-bike-buttons';

/** The dock of a model's page: it asks for the bike picked there, as the page's own button does. */
export function BikeChatDock({
  buttons,
  prefill,
  bikeMessages,
  ...view
}: ChatDockViewProps & BikeButtons) {
  return <ChatDockView {...view} buttons={useBikeButtons({ buttons, prefill, bikeMessages })} />;
}
