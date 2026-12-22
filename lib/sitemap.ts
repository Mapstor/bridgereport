import { NextResponse } from 'next/server';
import { CONTENT_LASTMOD } from './lastmod';
import { SITE } from './urls';

const HEADERS = {
  'Content-Type': 'application/xml',
  'Cache-Control': 'public, max-age=86400, s-maxage=86400',
};
const esc = (u: string) => u.replace(/&/g, '&amp;');

/** A urlset of site paths ("/state/tx"), with the pictures on them where there are any. */
export function urlset(paths: string[], images: Record<string, string[]> = {}): NextResponse {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${Object.keys(images).length ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : ''}>
${paths.map((p) => `  <url><loc>${esc(SITE + p)}</loc><lastmod>${CONTENT_LASTMOD}</lastmod>${(images[p] ?? []).map((i) => `<image:image><image:loc>${esc(SITE + i)}</image:loc></image:image>`).join('')}</url>`).join('\n')}
</urlset>`;
  return new NextResponse(xml, { headers: HEADERS });
}

/** A sitemap index of sitemap paths. */
export function sitemapIndex(paths: string[]): NextResponse {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <sitemap><loc>${esc(SITE + p)}</loc><lastmod>${CONTENT_LASTMOD}</lastmod></sitemap>`).join('\n')}
</sitemapindex>`;
  return new NextResponse(xml, { headers: HEADERS });
}
