import { createContext } from 'react';

/** The article the editor belongs to (null until it is saved once): the photos of its images. */
export const ArticleIdContext = createContext<string | null>(null);

/** Asks the next image that appears to take the cursor into its alt box, once. */
export interface AltFocusRequest {
  request: () => void;
  /** True once after `request`: the image that asked takes the focus. */
  take: () => boolean;
}

export function createAltFocusRequest(): AltFocusRequest {
  let wanted = false;
  return {
    request: () => {
      wanted = true;
    },
    take: () => {
      const was = wanted;
      wanted = false;
      return was;
    },
  };
}

export const AltFocusContext = createContext<AltFocusRequest>(createAltFocusRequest());
