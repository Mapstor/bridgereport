/**
 * JSON-LD for the national list pages: the page with its picture, Article + ItemList + Dataset +
 * questions + BreadcrumbList. The shared entities come from lib/schema.ts.
 */
import { commonName } from '@/lib/names';
import type { Diagram } from '@/lib/diagrams';
import { label } from '@/lib/labels';
import { article, breadcrumbs, dataset, drawing, faqPage, webPage, type Picture } from '@/lib/schema';
import { SITE, bridgePath } from '@/lib/urls';

interface RankingItem {
  id: string;
  /** as the page prints it; else the bridge's name or its road over crossing */
  title?: string;
  facilityCarried?: string | null;
  featuresIntersected?: string | null;
}

interface RankingJsonLdProps {
  headline: string;
  description: string;
  canonicalUrl: string;
  picture: Picture;
  /** drawings shown on the page as picture files */
  diagrams?: Diagram[];
  items: RankingItem[];
  listName: string;
  listDescription: string;
  itemListOrder?: 'Ascending' | 'Descending';
  breadcrumbItems: { label: string; href?: string }[];
  /** what the list measures, for the Dataset node */
  measured?: string[];
  /** words people look the data up by */
  keywords?: string[];
  /** the list as a file, as a site path */
  csv?: string;
  /** place the list covers */
  place?: string;
  /** questions answered on the page, as printed there */
  faq?: [string, string][];
}

export default function RankingJsonLd({ headline, description, canonicalUrl: url, picture, diagrams = [], items, listName, listDescription, itemListOrder = 'Descending', breadcrumbItems, measured, keywords, csv, place = 'United States', faq }: RankingJsonLdProps) {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      webPage({ url, name: headline, description, picture }),
      article({ url, headline, description, images: [drawing(picture), ...diagrams.map((d) => drawing(d, d.title))] }),
      {
        '@type': 'ItemList',
        name: listName,
        description: listDescription,
        numberOfItems: items.length,
        itemListOrder: `https://schema.org/ItemListOrder${itemListOrder}`,
        itemListElement: items.slice(0, 100).map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.title ?? commonName(item.id) ?? label(item.id, item.facilityCarried ?? null, item.featuresIntersected ?? null),
          url: SITE + bridgePath(item.id),
        })),
      },
      ...(measured ? [dataset({ url, name: listName, description: listDescription, measured, keywords, csv, place: { '@type': place === 'United States' ? 'Place' : 'State', name: place } })] : []),
      ...(faq?.length ? [faqPage(faq)] : []),
      breadcrumbs(breadcrumbItems, url),
    ],
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />;
}
