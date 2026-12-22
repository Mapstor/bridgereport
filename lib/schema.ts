import { CONTENT_LASTMOD } from './lastmod';
import { SITE } from './urls';

// The people, organisations and shared nodes of the structured data, written out wherever they are
// named. A bare { '@id': … } that points into another script block is not followed: Search Console
// listed 53 data sets with "Invalid object type for field creator" because of it (2026-12-22). The @id
// stays, so that the copies are one entity; the full ones stand in app/layout.tsx.

type Node = Record<string, unknown>;

export interface Picture {
  /** site path */
  src: string;
  w: number;
  h: number;
  alt: string;
}

export const LOGO: Node = { '@type': 'ImageObject', '@id': `${SITE}/#logo`, url: `${SITE}/logo.png`, contentUrl: `${SITE}/logo.png`, width: 512, height: 512 };
export const ORG: Node = { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'BridgeReport.org', url: SITE, logo: LOGO };
export const AUTHOR: Node = { '@type': 'Person', '@id': `${SITE}/#author`, name: 'Marko Visic', url: `${SITE}/about`, sameAs: ['https://www.linkedin.com/in/marko-visic/'] };
export const WEBSITE: Node = { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'BridgeReport.org', url: SITE };
export const FHWA: Node = { '@type': 'GovernmentOrganization', name: 'Federal Highway Administration', url: 'https://highways.dot.gov/' };

const TERMS = `${SITE}/terms#drawings`;
/** our own drawing, which others may use: what Google Images needs to say so */
export const drawing = (p: Picture, name?: string): Node => ({
  '@type': 'ImageObject', url: SITE + p.src, contentUrl: SITE + p.src, width: p.w, height: p.h, ...(name ? { name } : {}), caption: p.alt,
  license: TERMS, acquireLicensePage: TERMS, creditText: 'BridgeReport.org', copyrightNotice: 'BridgeReport.org', creator: { '@type': 'Organization', name: 'BridgeReport.org', url: SITE },
});

/** when a page first stood on the site, by the first part of its address (git log) */
const APRIL = new Set(['', 'longest-bridges', 'longest-span-bridges', 'most-trafficked-bridges', 'oldest-bridges', 'historic-bridges', 'worst-condition-bridges', 'worst-bridges', 'covered-bridges', 'bridge', 'state', 'city', 'methodology', 'rankings', 'bridges-near-me', 'about', 'contact']);
export function published(url: string): string {
  const [first, second, third] = url.replace(SITE, '').split('/').slice(1);
  if (first === 'longest-bridges' && second) return '2026-12-21';
  if (first === 'covered-bridges' && third) return '2026-12-22';
  return APRIL.has(first ?? '') ? '2026-04-06' : '2026-12-22';
}

/** the page itself: who made it, when, and the picture Google may show beside it */
export const webPage = ({ url, name, description, picture, type = 'WebPage', about, extra = {} }: { url: string; name: string; description?: string; picture?: Picture | null; type?: string; about?: Node; extra?: Node }): Node => ({
  '@type': type,
  '@id': url,
  url,
  name,
  ...(description ? { description } : {}),
  inLanguage: 'en-US',
  ...(about ? { about } : {}),
  isPartOf: WEBSITE,
  author: AUTHOR,
  publisher: ORG,
  datePublished: published(url),
  dateModified: CONTENT_LASTMOD,
  ...(picture ? { primaryImageOfPage: drawing(picture) } : {}),
  ...extra,
});

/** Google reads headlines up to 110 characters: a longer one ends with its first sentence */
const brief = (h: string): string => (h.length <= 110 ? h : h.match(/^.{20,109}?\.(?= )/)?.[0] ?? `${h.slice(0, 108).replace(/\s+\S*$/, '')}…`);

/** a page that explains or lists something */
export const article = ({ url, headline, description, images = [], type = 'Article', extra = {} }: { url: string; headline: string; description: string; images?: (string | Node)[]; type?: string; extra?: Node }): Node => ({
  '@type': type,
  '@id': `${url}#article`,
  headline: brief(headline),
  description,
  url,
  mainEntityOfPage: { '@type': 'WebPage', '@id': url },
  inLanguage: 'en-US',
  datePublished: published(url),
  dateModified: CONTENT_LASTMOD,
  ...(images.length ? { image: images } : {}),
  isPartOf: WEBSITE,
  author: AUTHOR,
  publisher: ORG,
  ...extra,
});

/** what the federal inventory holds is in the public domain; lists with our own work in them are CC BY */
export const PUBLIC_DOMAIN = 'https://www.usa.gov/government-works';
export const CC_BY = 'https://creativecommons.org/licenses/by/4.0/';

/** the list or table of a page as a data set */
export function dataset({ url, name, description, place = { '@type': 'Place', name: 'United States' }, measured, keywords = [], csv, creator = ORG, license = PUBLIC_DOMAIN, extra = {} }: {
  url: string; name: string; description: string; place?: Node; measured?: string[]; keywords?: string[]; /** the file, as a site path */ csv?: string; creator?: Node; license?: string; extra?: Node;
}): Node {
  return {
    '@type': 'Dataset',
    '@id': `${url}#dataset`,
    name,
    // Google wants 50 characters or more
    description: description.length >= 50 ? description : `${description.replace(/\.$/, '')}. From the 2025 National Bridge Inventory, published by the Federal Highway Administration.`,
    url,
    datePublished: published(url),
    dateModified: CONTENT_LASTMOD,
    temporalCoverage: '2025',
    spatialCoverage: place,
    keywords: ['National Bridge Inventory', 'bridges', 'bridge condition', String(place.name), ...keywords],
    ...(measured ? { variableMeasured: measured } : {}),
    isAccessibleForFree: true,
    license,
    creator,
    publisher: ORG,
    isBasedOn: 'https://www.fhwa.dot.gov/bridge/nbi.cfm',
    ...(csv ? { distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: SITE + csv }] } : {}),
    ...extra,
  };
}

export const faqPage = (faq: [string, string][]): Node => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

/** the last crumb is the page itself */
export const breadcrumbs = (crumbs: { label: string; href?: string }[], url: string): Node => ({
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, item: c.href ? SITE + (c.href === '/' ? '' : c.href) : url })),
});
