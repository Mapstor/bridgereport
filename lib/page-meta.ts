import type { Metadata } from 'next';
import { PIC } from './pictures';
import type { Picture } from './schema';

/** title, description, canonical and share text of a page, with its picture (lib/pictures.ts): no words
 *  in it, since Google may set it small beside the result */
export function pageMeta({ title, description, url, picture = PIC.us }: { title: string; description: string; url: string; picture?: Picture }): Metadata {
  const images = [{ url: picture.src, width: picture.w, height: picture.h, alt: picture.alt }];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, type: 'website', url, siteName: 'BridgeReport.org', locale: 'en_US', images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
