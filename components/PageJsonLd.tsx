import { CONTENT_LASTMOD } from '@/lib/lastmod';
import { SITE } from '@/lib/urls';
import type { Diagram } from '@/lib/diagrams';

type Node = Record<string, unknown>;

// what Google Images needs to show that a picture may be used and how
const TERMS = `${SITE}/terms#drawings`;
const licensed = (d: Diagram): Node => ({
  '@type': 'ImageObject', contentUrl: SITE + d.src, width: d.w, height: d.h, name: d.title, caption: d.alt,
  license: TERMS, acquireLicensePage: TERMS, creditText: 'BridgeReport.org', copyrightNotice: 'BridgeReport.org', creator: { '@type': 'Organization', name: 'BridgeReport.org', url: SITE },
});

// Article + breadcrumbs + questions for a page that is no list; author, publisher and site by @id (app/layout.tsx).
export default function PageJsonLd({ headline, description, url, crumbs, faq = [], extra = [], images = [], pictures = [] }: { headline: string; description: string; url: string; crumbs: { label: string; href?: string }[]; faq?: [string, string][]; extra?: Node[]; /** pictures on the page, as site paths */ images?: string[]; /** our drawings, which others may use (terms, "Drawings you may use") */ pictures?: Diagram[] }) {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline,
        description,
        url,
        mainEntityOfPage: url,
        dateModified: CONTENT_LASTMOD,
        image: images.length || pictures.length ? [...pictures.map(licensed), ...images.map((i) => SITE + i), `${url}/opengraph-image`] : `${url}/opengraph-image`,
        isPartOf: { '@id': `${SITE}/#website` },
        author: { '@id': `${SITE}/#author` },
        publisher: { '@id': `${SITE}/#organization` },
      },
      ...extra,
      { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, item: c.href ? SITE + (c.href === '/' ? '' : c.href) : url })) },
      ...(faq.length ? [{ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] : []),
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
}
