import { CONTENT_LASTMOD } from '@/lib/lastmod';
import { SITE, bridgePath } from '@/lib/urls';
import type { Covered } from '@/lib/covered';

// Collection page + list + dataset for the covered bridge pages; author and publisher by @id (app/layout.tsx).
export default function CoveredJsonLd({ name, description, url, rows, crumbs, faq, csv, place = 'United States' }: { name: string; description: string; url: string; rows: Covered[]; crumbs: { label: string; href?: string }[]; faq: [string, string][]; csv?: string; place?: string }) {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#page`,
        url,
        name,
        description,
        dateModified: CONTENT_LASTMOD,
        isPartOf: { '@id': `${SITE}/#website` },
        author: { '@id': `${SITE}/#author` },
        publisher: { '@id': `${SITE}/#organization` },
        mainEntity: {
          '@type': 'ItemList',
          name,
          numberOfItems: rows.length,
          itemListElement: rows.slice(0, 100).map((b, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: { '@type': 'TouristAttraction', name: b.name, url: b.ids[0] ? SITE + bridgePath(b.ids[0]) : `${url}#${b.key}`, ...(b.lat != null ? { geo: { '@type': 'GeoCoordinates', latitude: b.lat, longitude: b.lon } } : {}) },
          })),
        },
      },
      ...(csv
        ? [
            {
              '@type': 'Dataset',
              '@id': `${url}#dataset`,
              name: `${name} (list)`,
              description,
              url,
              dateModified: CONTENT_LASTMOD,
              creator: { '@id': `${SITE}/#organization` },
              license: 'https://creativecommons.org/licenses/by/4.0/',
              isAccessibleForFree: true,
              spatialCoverage: { '@type': 'Place', name: place },
              variableMeasured: ['Position', 'Year built', 'Length', 'Open to cars', 'National Register listing'],
              distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: SITE + csv }],
            },
          ]
        : []),
      { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, item: c.href ? SITE + (c.href === '/' ? '' : c.href) : url })) },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
}
