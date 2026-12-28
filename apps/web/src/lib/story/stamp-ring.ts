/**
 * The ring that the words of the story's round stamps run round, in a 200-unit box: from the left,
 * over the top.
 */
export const STAMP_RING_PATH = 'M100 100 m-70 0 a70 70 0 1 1 140 0 a70 70 0 1 1 -140 0';
/** The ring's length, less a gap: the words spread over it. */
export const STAMP_RING_LENGTH = 436;
/** How many Latin capitals fit once round the ring at its drawn size. */
export const STAMP_RING_UNITS = 52;
/** What closes each copy of a stamp's words round its ring. */
export const STAMP_RING_SEPARATOR = ' ★ ';
