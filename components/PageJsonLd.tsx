import { CONTENT_LASTMOD } from '@/lib/lastmod';
import { SITE } from '@/lib/urls';

type Node = Record<string, unknown>;

// Article + breadcrumbs + questions for a page that is no list; author, publisher and site by @id (app/layout.tsx).
export default function PageJsonLd({ headline, description, url, crumbs, faq = [], extra = [], images = [] }: { headline: string; description: string; url: string; crumbs: { label: string; href?: string }[]; faq?: [string, string][]; extra?: Node[]; /** pictures on the page, as site paths */ images?: string[] }) {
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
        image: images.length ? [...images.map((i) => SITE + i), `${url}/opengraph-image`] : `${url}/opengraph-image`,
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
