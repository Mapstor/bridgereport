/**
 * JSON-LD for the national list pages: Article + ItemList + Dataset + BreadcrumbList,
 * tied to the site-wide author and organization by @id (app/layout.tsx).
 */
import { CONTENT_LASTMOD } from '@/lib/lastmod';
import { commonName } from '@/lib/names';
import { label } from '@/lib/labels';
import { SITE, bridgePath } from '@/lib/urls';

interface RankingItem {
  id: string;
  /** as the page prints it; else the bridge's name or its road over crossing */
  title?: string;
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
  /** questions answered on the page, as printed there */
  faq?: [string, string][];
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
  faq,
}: RankingJsonLdProps) {
  const listItems = items.slice(0, 100).map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.title ?? commonName(item.id) ?? label(item.id, item.facilityCarried ?? null, item.featuresIntersected ?? null),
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
        image: `${canonicalUrl}/opengraph-image`,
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
      ...(faq?.length ? [{ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] : []),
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
