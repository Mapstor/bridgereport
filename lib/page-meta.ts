import type { Metadata } from 'next';

/** title, description, canonical and share text of a page. Its card comes from the route's own
 *  opengraph-image; a route without one sets siteCard, since Next drops the parent's */
export function pageMeta({ title, description, url, siteCard = false }: { title: string; description: string; url: string; siteCard?: boolean }): Metadata {
  const images = siteCard ? { images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: "America's highway bridges, rated" }] } : {};
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, type: 'website', url, ...images },
    twitter: { card: 'summary_large_image', title, description, ...images },
  };
}
