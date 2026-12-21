import { useState, type ChangeEvent } from 'react';

/**
 * A text box inside an editor node: it shows what was typed at once, and sends it up. A value that
 * comes back different from what it last saw (undo, content replaced) replaces the text. The node
 * view gets its new props a moment after each keystroke, so a box that only echoed them would
 * throw the caret to the end.
 */
export function useSyncedText(value: string, send: (text: string) => void) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    setText(value);
  }
  return {
    text,
    change: (event: ChangeEvent<HTMLInputElement>) => {
      setText(event.target.value);
      send(event.target.value);
    },
  };
}
