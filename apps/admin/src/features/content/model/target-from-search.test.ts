import { describe, expect, it } from 'vitest';
import { targetFromSearch } from './target-from-search';

const search = (query: string) => new URLSearchParams(query);

describe('targetFromSearch', () => {
  it('is a guide when no parameter names a target', () => {
    expect(targetFromSearch(search(''))).toEqual({ kind: 'GUIDE' });
    expect(targetFromSearch(search('tab=en'))).toEqual({ kind: 'GUIDE' });
  });

  it('reads a site page', () => {
    expect(targetFromSearch(search('page=ABOUT'))).toEqual({ kind: 'PAGE', page: 'ABOUT' });
  });

  it('reads a model', () => {
    expect(targetFromSearch(search('model=m1'))).toEqual({ kind: 'MODEL', modelId: 'm1' });
  });

  it('refuses an unknown page', () => {
    expect(targetFromSearch(search('page=HOME'))).toBeNull();
    expect(targetFromSearch(search('page='))).toBeNull();
  });

  it('refuses a page together with a model', () => {
    expect(targetFromSearch(search('page=ABOUT&model=m1'))).toBeNull();
  });

  it('refuses an empty model', () => {
    expect(targetFromSearch(search('model='))).toBeNull();
  });
});
