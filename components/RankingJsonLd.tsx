/**
 * JSON-LD for the national list pages: Article + ItemList + Dataset + BreadcrumbList,
 * tied to the site-wide author and organization by @id (app/layout.tsx).
 */
import { CONTENT_LASTMOD } from '@/lib/lastmod';
import { commonName } from '@/lib/names';
import { SITE, bridgePath } from '@/lib/urls';

interface RankingItem {
  id: string;
  facilityCarried?: string | null;
  featuresIntersected?: string | null;
}

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface RankingJsonLdProps {
  headline: string;
  description: string;
  canonicalUrl: string;
  items: RankingItem[];
  listName: string;
  listDescription: string;
  itemListOrder?: 'Ascending' | 'Descending';
  breadcrumbItems?: BreadcrumbItem[];
  /** what the list measures, for the Dataset node */
  measured?: string[];
  /** place the list covers */
  place?: string;
}

export default function RankingJsonLd({
  headline,
  description,
  canonicalUrl,
  items,
  listName,
  listDescription,
  itemListOrder = 'Descending',
  breadcrumbItems,
  measured,
  place = 'United States',
}: RankingJsonLdProps) {
  const listItems = items.slice(0, 100).map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: commonName(item.id) ?? ([item.facilityCarried, item.featuresIntersected].filter(Boolean).join(' over ') || 'Bridge'),
    url: SITE + bridgePath(item.id),
  }));

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${canonicalUrl}#article`,
        headline,
        description,
        url: canonicalUrl,
        mainEntityOfPage: canonicalUrl,
        inLanguage: 'en-US',
        dateModified: CONTENT_LASTMOD,
        author: { '@id': `${SITE}/#author` },
        publisher: { '@id': `${SITE}/#organization` },
        isPartOf: { '@id': `${SITE}/#website` },
      },
      {
        '@type': 'ItemList',
        name: listName,
        description: listDescription,
        numberOfItems: items.length,
        itemListOrder: `https://schema.org/ItemListOrder${itemListOrder}`,
        itemListElement: listItems,
      },
      ...(measured
        ? [
            {
              '@type': 'Dataset',
              '@id': `${canonicalUrl}#dataset`,
              name: listName,
              description: listDescription.length >= 50 ? listDescription : `${listDescription}. From the 2025 National Bridge Inventory, published by the Federal Highway Administration.`,
              url: canonicalUrl,
              dateModified: CONTENT_LASTMOD,
              temporalCoverage: '2025',
              spatialCoverage: { '@type': 'Place', name: place },
              variableMeasured: measured,
              isAccessibleForFree: true,
              license: 'https://www.usa.gov/government-works',
              creator: { '@id': `${SITE}/#organization` },
              isBasedOn: 'https://www.fhwa.dot.gov/bridge/nbi.cfm',
            },
          ]
        : []),
      ...(breadcrumbItems
        ? [
            {
              '@type': 'BreadcrumbList',
              itemListElement: breadcrumbItems.map((item, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: item.label,
                ...(item.href ? { item: SITE + item.href } : {}),
              })),
            },
          ]
        : []),
    ],
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />;
}
