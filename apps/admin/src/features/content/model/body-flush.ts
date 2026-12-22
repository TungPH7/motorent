import { createContext } from 'react';

/** What the form may ask of a body editor that is open. */
export interface BodyEditorHandle {
  /** Sends typing that is still waiting for its pause, now. */
  flush: () => void;
  /** The editor holds text it could not turn into a body the api accepts. */
  isRefused: () => boolean;
}

/**
 * The open body editors, for the form around them. The editor sends typing a moment after the last
 * key; "Lưu nháp", "Xem thử" and leaving the page must not read the form before that.
 */
export interface BodyFlush {
  register: (editor: BodyEditorHandle) => () => void;
  /** Sends the waiting typing of every open editor, synchronously. */
  flushAll: () => void;
  /** Some open editor has text the form does not hold, because it is not a valid body. */
  hasRefused: () => boolean;
}

export function createBodyFlush(): BodyFlush {
  const editors = new Set<BodyEditorHandle>();
  return {
    register: (editor) => {
      editors.add(editor);
      return () => {
        editors.delete(editor);
      };
    },
    flushAll: () => {
      for (const editor of editors) editor.flush();
    },
    hasRefused: () => [...editors].some((editor) => editor.isRefused()),
  };
}

export const BodyFlushContext = createContext<BodyFlush>(createBodyFlush());
