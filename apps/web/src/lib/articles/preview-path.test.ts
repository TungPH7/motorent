import { describe, expect, it } from 'vitest';
import { articleFixture } from '~/testing/msw/public-api';
import { previewPath } from './preview-path';

describe('previewPath', () => {
  it('sends a guide to its slug', () => {
    expect(previewPath(articleFixture({ slug: 'rouler' }))).toBe('/guides/rouler');
  });

  it('sends a page to its own path', () => {
    expect(previewPath(articleFixture({ kind: 'PAGE', page: 'TERMS', slug: '' }))).toBe('/terms');
    expect(previewPath(articleFixture({ kind: 'PAGE', page: 'PRIVACY', slug: '' }))).toBe(
      '/privacy',
    );
  });

  it('sends a model description to its bike page', () => {
    expect(previewPath(articleFixture({ kind: 'MODEL', modelSlug: 'e2e-evo', slug: '' }))).toBe(
      '/bikes/e2e-evo',
    );
  });

  it('has no place for a page or model article without its target', () => {
    expect(previewPath(articleFixture({ kind: 'MODEL', modelSlug: null, slug: '' }))).toBeNull();
    expect(previewPath(articleFixture({ kind: 'PAGE', page: null, slug: '' }))).toBeNull();
  });
});
