import { GUIDE_TOPICS, PUBLISH_PROBLEM_CODES, SITE_PAGES } from '@motorent/contracts/articles';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@motorent/contracts/audit';
import { ERROR_CODES } from '@motorent/contracts/errors';
import { BIKE_COLORS } from '@motorent/contracts/bike-colors';
import { ISLAND_LANDMARKS } from '@motorent/contracts/fleet';
import { THEME_KEYS } from '@motorent/contracts/themes';
import { PHOTO_KINDS, PHOTO_OWNER_TYPES } from '@motorent/contracts/photos';
import { ROLES } from '@motorent/contracts/roles';
import { describe, expect, it } from 'vitest';
import { LIVING_PHOTO_ERROR_CODES } from '~/lib/living-photo/living-photo-error';
import vi from './vi.json';

const NEW_ERROR_CODES = [
  ERROR_CODES.PAYLOAD_TOO_LARGE,
  ERROR_CODES.ARTICLE_CHANGED,
  ERROR_CODES.ARTICLE_NOT_PUBLISHABLE,
  ERROR_CODES.PREVIEW_UNAVAILABLE,
  ERROR_CODES.CONFLICT_ARTICLE_EXISTS,
  ERROR_CODES.DEPTH_MAP_INVALID,
  ERROR_CODES.DEPTH_MAP_TOO_LARGE,
  ERROR_CODES.DEPTH_MAP_MISMATCH,
  ERROR_CODES.DEPTH_MAP_MODEL_ONLY,
] as const;

function keysOf(namespace: object): string[] {
  return Object.keys(namespace);
}

describe('vi.json covers what the contracts name', () => {
  it('translates every role', () => {
    expect(keysOf(vi.roles)).toEqual(expect.arrayContaining([...ROLES]));
  });

  it('translates the article and depth map error codes', () => {
    expect(keysOf(vi.errors)).toEqual(expect.arrayContaining([...NEW_ERROR_CODES]));
  });

  it('translates the codes of the living photo maker', () => {
    expect(keysOf(vi.errors)).toEqual(expect.arrayContaining([...LIVING_PHOTO_ERROR_CODES]));
  });

  it('names every site page and every body problem', () => {
    expect(keysOf(vi.content.pages)).toEqual(expect.arrayContaining([...SITE_PAGES]));
    expect(keysOf(vi.content.problems.body)).toEqual(
      expect.arrayContaining([PUBLISH_PROBLEM_CODES.QUESTION_REQUIRED]),
    );
  });

  it('labels every audit action and entity type', () => {
    expect(keysOf(vi.audit.actions)).toEqual(expect.arrayContaining([...AUDIT_ACTIONS]));
    expect(keysOf(vi.audit.entities)).toEqual(expect.arrayContaining([...AUDIT_ENTITY_TYPES]));
  });

  it('labels the fields of the theme settings in the audit log', () => {
    expect(keysOf(vi.audit.fields)).toEqual(
      expect.arrayContaining([
        'themes',
        ...THEME_KEYS,
        'enabled',
        'startOffset',
        'endOffset',
        'startsOn',
        'endsOn',
      ]),
    );
  });

  it('labels the fields of the measurement settings in the audit log', () => {
    expect(keysOf(vi.audit.fields)).toEqual(
      expect.arrayContaining([
        'measurement',
        'ga4Id',
        'adsId',
        'adsChatLabel',
        'adsCallLabel',
        'naverVerification',
      ]),
    );
  });

  it('names every island landmark, on the form and in the audit log', () => {
    expect(keysOf(vi.fleet.landmarks)).toEqual([...ISLAND_LANDMARKS]);
    expect(keysOf(vi.audit.values)).toEqual(expect.arrayContaining([...ISLAND_LANDMARKS]));
    expect(keysOf(vi.audit.fields)).toContain('islandLandmark');
  });

  it('names every bike colour, on the form and in the audit log', () => {
    expect(keysOf(vi.fleet.colors)).toEqual([...BIKE_COLORS]);
    expect(keysOf(vi.audit.values)).toEqual(expect.arrayContaining([...BIKE_COLORS]));
    expect(keysOf(vi.audit.fields)).toContain('modelYear');
  });

  it('names every guide topic in the audit log', () => {
    expect(keysOf(vi.audit.values)).toEqual(expect.arrayContaining([...GUIDE_TOPICS]));
    expect(keysOf(vi.audit.fields)).toEqual(expect.arrayContaining(['topic', 'authorName']));
  });

  it('names the hero and island photo kinds in the audit log', () => {
    expect(keysOf(vi.audit.values)).toEqual(
      expect.arrayContaining(['HOME_HERO_WIDE', 'HOME_HERO_TALL', 'BIKE_ISLAND']),
    );
  });

  it('names every photo kind and owner', () => {
    expect(keysOf(vi.photos.kinds)).toEqual(expect.arrayContaining([...PHOTO_KINDS]));
    expect(keysOf(vi.photos.owners)).toEqual(expect.arrayContaining([...PHOTO_OWNER_TYPES]));
  });
});
