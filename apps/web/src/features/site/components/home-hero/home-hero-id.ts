/**
 * The hero's id: the chat dock gives way to it while it is on screen (app/[locale]/page.tsx). In a
 * module of its own, so the page reads it without importing the hero: the hero's styles then come
 * into the page's order only through HomePage, and the CSS chunking (next.config.ts) keeps the home
 * page's own styles in one stylesheet.
 */
export const HOME_HERO_ID = 'home-hero';
