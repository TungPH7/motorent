import type { ChatButton, ChatButtons } from './chat-buttons';

/** The same buttons with another ready message; the links that take none stay as they are. */
export function withMessage(buttons: ChatButtons, from: string, to: string): ChatButtons {
  const [old, message] = [encodeURIComponent(from), encodeURIComponent(to)];
  const change = (button: ChatButton): ChatButton => ({
    ...button,
    href: button.href?.replace(old, () => message) ?? null,
  });
  return { ...buttons, main: buttons.main.map(change), more: buttons.more.map(change) };
}
