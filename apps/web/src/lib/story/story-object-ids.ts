/**
 * The objects of the home story's sprite (lib/story/story-objects, served at /story-objects.svg),
 * each a <symbol> the frames draw with <use href>. Frames 4–9 append theirs.
 */
export const STORY_OBJECT_IDS = ['scooter'] as const;
export type StoryObjectId = (typeof STORY_OBJECT_IDS)[number];

/** Where <use href> finds an object: the sprite's address (with its version) and the symbol. */
export function storyObjectHref(spriteUrl: string, id: StoryObjectId): string {
  return `${spriteUrl}#${id}`;
}
