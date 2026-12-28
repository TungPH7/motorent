/**
 * The objects of the home story's sprite (lib/story/story-objects, served at /story-objects.svg),
 * each a <symbol> the frames draw with <use href>. Frames 4–9 append theirs.
 */
export const STORY_OBJECT_IDS = [
  'scooter',
  // Frame 4: the km post, the key with its tag, the chat's read ticks, the contract's ticked box,
  // its signature, and the string the hotel tag hangs by.
  'km-post',
  'key',
  'tick',
  'check',
  'signature',
  'tag-string',
  // Frame 5: the postage stamp, the postmark, and the arrow after its links.
  'postage-stamp',
  'postmark',
  'arrow',
  // Frame 6: the receipt's barcode, and the arrow drawn with the map's marker beside its note.
  'barcode',
  'marker-arrow',
  // Frame 7: the emblem on the two permits, the bike on the licence card, and the loop the marker
  // draws round the card's class.
  'idp-emblem',
  'licence-bike',
  'marker-loop',
  // Frame 8: the rating's star, the cord the sign hangs by, and the door's handle.
  'star',
  'sign-cord',
  'door-handle',
] as const;
export type StoryObjectId = (typeof STORY_OBJECT_IDS)[number];

/** Where <use href> finds an object: the sprite's address (with its version) and the symbol. */
export function storyObjectHref(spriteUrl: string, id: StoryObjectId): string {
  return `${spriteUrl}#${id}`;
}
