/**
 * robots.txt - Search engine crawler directives
 * GET /robots.txt
 */

import { NextResponse } from 'next/server';

// /_next/ and /static/ must stay crawlable: Google renders pages with their CSS and scripts.
// ?_rsc= is Next's own navigation payload, a second copy of a page that is already HTML.
// Share cards (opengraph-image) stay open to social networks; search engines were crawling
// them as pages (a fifth of the "crawled, not indexed" list), so their group leaves them out.
const COMMON = `Disallow: /api/
Disallow: /embed/
Disallow: /*_rsc=`;

// built once, at deploy
export const dynamic = 'force-static';

export async function GET() {
  const robotsTxt = `# BridgeReport.org
User-agent: *
${COMMON}

User-agent: Googlebot
User-agent: Bingbot
${COMMON}
Disallow: /bridge/*/opengraph-image
Disallow: /city/*/opengraph-image

Sitemap: https://www.bridgereport.org/sitemap-index.xml
`;

  return new NextResponse(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
