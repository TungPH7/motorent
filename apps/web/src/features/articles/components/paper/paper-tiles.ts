import type { GuideTopic } from '@motorent/contracts/articles';

/** The floors of cement tiles a paper can lie on (paper-tokens.module.css has their colours). */
export type PaperTiles = 'green' | 'red' | 'blue';

/** The law's pages lie on the red floor, as drawn; the other topics on the front page's. */
export const topicTiles = (topic: GuideTopic | null): PaperTiles =>
  topic === 'LICENCE_LAW' ? 'red' : 'green';
