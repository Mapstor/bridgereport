import { PIC } from '@/lib/pictures';
import { breadcrumbs, CC_BY, dataset, faqPage, webPage } from '@/lib/schema';
import { SITE, bridgePath } from '@/lib/urls';
import type { Covered } from '@/lib/covered';

// Collection page + list + data set for the covered bridge pages.
export default function CoveredJsonLd({ name, description, url, rows, crumbs, faq, csv, place = 'United States' }: { name: string; description: string; url: string; rows: Covered[]; crumbs: { label: string; href?: string }[]; faq: [string, string][]; csv?: string; place?: string }) {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      webPage({
        url, name, description, picture: PIC.covered, type: 'CollectionPage',
        extra: {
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
      }),
      // our own list, put together from several sources
      ...(csv
        ? [dataset({
            url, csv, license: CC_BY, name: `${name} (list)`, description, keywords: ['covered bridges'],
            measured: ['Position', 'Year built', 'Length', 'Open to cars', 'National Register listing'],
            place: { '@type': place === 'United States' ? 'Place' : 'State', name: place },
            extra: { isBasedOn: ['https://www.fhwa.dot.gov/bridge/nbi.cfm', 'https://www.wikidata.org/'] },
          })]
        : []),
      breadcrumbs(crumbs, url),
      faqPage(faq),
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
}
