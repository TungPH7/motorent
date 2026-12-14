import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { JsonLd } from './json-ld';

describe('JsonLd', () => {
  it('cannot be broken out of by a shop name with </script>', () => {
    const data = { '@type': 'AutoRental', name: '</script><script>alert(1)</script><!-- Tiệm' };
    const html = renderToStaticMarkup(<JsonLd data={data} />);
    expect(html.match(/<\/script/gi)).toHaveLength(1);
    const scripts = new DOMParser().parseFromString(html, 'text/html').querySelectorAll('script');
    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.getAttribute('type')).toBe('application/ld+json');
    expect(JSON.parse(scripts[0]?.textContent ?? '')).toEqual(data);
  });
});
