// @vitest-environment node
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import proxy from './proxy';

const ORIGIN = 'http://site.test';
const visit = (path: string) => proxy(new NextRequest(new URL(path, ORIGIN)));

describe('proxy', () => {
  it('redirects / to /en with 308, keeping the query', () => {
    const response = visit('/?utm_source=x&gclid=1');
    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe(`${ORIGIN}/en?utm_source=x&gclid=1`);
  });

  it('rewrites an unknown first segment to an English 404', () => {
    for (const path of ['/de', '/de/x', '/EN', '/zh-Hans']) {
      const response = visit(path);
      expect(response.headers.get('location'), path).toBeNull();
      expect(response.headers.get('x-middleware-rewrite'), path).toBe(`${ORIGIN}/en${path}`);
    }
  });

  it('lets a path in one of the six languages through, with no cookie or Link header', () => {
    for (const path of ['/en', '/zh/xe', '/vi', '/ko/', '/ja/x', '/fr']) {
      const response = visit(path);
      expect(response.headers.get('location'), path).toBeNull();
      expect(response.headers.get('set-cookie'), path).toBeNull();
      expect(response.headers.get('link'), path).toBeNull();
    }
  });
});
