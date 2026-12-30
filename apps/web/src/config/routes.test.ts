import { describe, expect, it } from 'vitest';
import { ROUTES } from './routes';

describe('ROUTES of the guides', () => {
  it('has the first page of the guides at their own address', () => {
    expect(ROUTES.guidesPage(1)).toBe('/guides');
    expect(ROUTES.guidesPage(2)).toBe('/guides/page/2');
  });

  it('has a topic page, and its further pages under it', () => {
    expect(ROUTES.guideTopic('road-trips')).toBe('/guides/topics/road-trips');
    expect(ROUTES.guideTopic('road-trips', 1)).toBe('/guides/topics/road-trips');
    expect(ROUTES.guideTopic('road-trips', 3)).toBe('/guides/topics/road-trips/page/3');
  });
});
