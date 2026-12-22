import { WEEKDAYS } from '@motorent/contracts/settings';
import { describe, expect, it } from 'vitest';
import { siteFixture } from '~/testing/msw/public-api';
import { breadcrumbs, faqPage, siteGraph } from './structured-data';

const INPUT = {
  shopName: 'Tiệm Thử',
  locale: 'en' as const,
  siteUrl: 'https://site.test',
  logoUrl: 'https://site.test/brand/logo-mark.svg',
  image: { url: 'https://site.test/en/opengraph-image', width: 1200, height: 630 },
};

type Node = Record<string, unknown>;
const node = (graph: { '@graph': Node[] }, type: string) =>
  graph['@graph'].find((entry) => entry['@type'] === type);

describe('siteGraph', () => {
  it('describes the shop as an AutoRental with address and opening hours', () => {
    const graph = siteGraph({ ...INPUT, site: siteFixture() });
    expect(graph['@context']).toBe('https://schema.org');
    expect(node(graph, 'AutoRental')).toEqual({
      '@type': 'AutoRental',
      '@id': 'https://site.test/#shop',
      name: 'Tiệm Thử',
      url: 'https://site.test/en',
      telephone: '+84 905 000 111',
      email: 'hello@example.com',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '1 Bạch Đằng, Hải Châu, Đà Nẵng',
        addressLocality: 'Da Nang',
        addressCountry: 'VN',
      },
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
          opens: '07:30',
          closes: '21:00',
        },
      ],
      image: {
        '@type': 'ImageObject',
        url: 'https://site.test/en/opengraph-image',
        width: 1200,
        height: 630,
      },
      parentOrganization: { '@id': 'https://site.test/#organization' },
    });
  });

  it('leaves closed days and empty fields out', () => {
    const hours = WEEKDAYS.map((day) => ({
      day,
      closed: day === 'MON',
      opensAt: day === 'SAT' ? '09:00' : '08:00',
      closesAt: '20:00',
    }));
    const shop = node(
      siteGraph({
        ...INPUT,
        site: siteFixture({ email: '', phone: '', address: '', openingHours: hours }),
      }),
      'AutoRental',
    );
    expect(shop).not.toHaveProperty('email');
    expect(shop).not.toHaveProperty('telephone');
    expect(shop).not.toHaveProperty('address');
    expect(shop?.openingHoursSpecification).toEqual([
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Sunday'],
        opens: '08:00',
        closes: '20:00',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Saturday'],
        opens: '09:00',
        closes: '20:00',
      },
    ]);
    const unknownHours = node(
      siteGraph({ ...INPUT, site: siteFixture({ openingHours: null }) }),
      'AutoRental',
    );
    expect(unknownHours).not.toHaveProperty('openingHoursSpecification');
  });

  it('names the website and the organisation', () => {
    const graph = siteGraph({ ...INPUT, locale: 'zh', site: siteFixture() });
    expect(node(graph, 'WebSite')).toEqual({
      '@type': 'WebSite',
      '@id': 'https://site.test/#website',
      name: 'Tiệm Thử',
      url: 'https://site.test/zh',
      inLanguage: 'zh-Hans',
      publisher: { '@id': 'https://site.test/#organization' },
    });
    expect(node(graph, 'Organization')).toEqual({
      '@type': 'Organization',
      '@id': 'https://site.test/#organization',
      name: 'Tiệm Thử',
      url: 'https://site.test',
      logo: { '@type': 'ImageObject', url: 'https://site.test/brand/logo-mark.svg' },
      telephone: '+84 905 000 111',
      email: 'hello@example.com',
    });
  });
});

describe('breadcrumbs', () => {
  it('numbers the trail from the home page', () => {
    expect(
      breadcrumbs([
        { name: 'Our bikes', url: 'https://site.test/en/bikes' },
        { name: 'Honda Lead', url: 'https://site.test/en/bikes/honda-lead' },
      ]),
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Our bikes', item: 'https://site.test/en/bikes' },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Honda Lead',
          item: 'https://site.test/en/bikes/honda-lead',
        },
      ],
    });
  });
});

describe('faqPage', () => {
  it('is a FAQPage of questions with their answers, leaving out a question with no answer', () => {
    const page = faqPage([
      { question: 'Q1', answer: 'A1' },
      { question: 'Q2', answer: '' },
      { question: 'Q3', answer: 'A3' },
    ]);
    expect(page['@type']).toBe('FAQPage');
    expect(page.mainEntity).toEqual([
      { '@type': 'Question', name: 'Q1', acceptedAnswer: { '@type': 'Answer', text: 'A1' } },
      { '@type': 'Question', name: 'Q3', acceptedAnswer: { '@type': 'Answer', text: 'A3' } },
    ]);
  });
});
