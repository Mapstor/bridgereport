import { article, breadcrumbs, drawing, faqPage, webPage, type Picture } from '@/lib/schema';
import type { Diagram } from '@/lib/diagrams';

type Node = Record<string, unknown>;

// The page with its picture, the article on it, breadcrumbs and questions, for a page that is no list.
export default function PageJsonLd({ headline, description, url, crumbs, picture, faq = [], extra = [], diagrams = [] }: { headline: string; description: string; url: string; crumbs: { label: string; href?: string }[]; /** the one Google may show beside the result */ picture: Picture; faq?: [string, string][]; extra?: Node[]; /** drawings with their parts named, on the page itself */ diagrams?: Diagram[] }) {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      webPage({ url, name: headline, description, picture }),
      article({ url, headline, description, images: [drawing(picture), ...diagrams.filter((d) => d.src !== picture.src).map((d) => drawing(d, d.title))] }),
      ...extra,
      breadcrumbs(crumbs, url),
      ...(faq.length ? [faqPage(faq)] : []),
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
}
