import type { NextConfig } from "next";

// what a bridge, city or state page reads: records (17 MB), cities (38 MB), names and lookups (9 MB)
const BRIDGE_FILES = ['./data/national.json', './data/records/*.json', './data/cities/*.json', './data/states/*.json', './data/meta/*.json', './data/curated/*.json', './data/covered.json', './data/covered-drives.json', './data/famous.json', './data/rivers/*.json', './data/roads/*.json'];

const LIST_CARD = ['./data/states/*.json', './data/state-lists/*.json', './data/cities/*.json', './data/curated/*.json', './data/meta/*.json', './data/fonts/*.woff'];

const nextConfig: NextConfig = {
  // Title, description and canonical always go out in <head>. Next streams them into the body
  // for browsers and for Googlebot, which then only sees them if it runs our scripts.
  htmlLimitedBots: /.*/,

  // Skip type checking during build (faster builds)
  typescript: {
    ignoreBuildErrors: process.env.SKIP_TYPE_CHECK === 'true',
  },

  // Skip ESLint during build (faster builds)
  eslint: {
    ignoreDuringBuilds: process.env.SKIP_LINT === 'true',
  },

  // 301 redirect bare domain → www (safety net — Vercel handles this at edge,
  // but this catches any requests that slip through)
  async redirects() {
    return [
      // GSC still has the retired /sitemap.xml on file; send it to the live index.
      {
        source: '/sitemap.xml',
        destination: '/sitemap-index.xml',
        permanent: true,
      },
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'bridgereport.org' }],
        destination: 'https://www.bridgereport.org/:path*',
        permanent: true,
      },
    ];
  },

  // Caching + security headers
  async headers() {
    return [
      {
        // Security baseline applied site-wide. X-Frame-Options is scoped further
        // down to allow /embed/* to render in third-party iframes.
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'geolocation=(self), microphone=(), camera=()' },
        ],
      },
      {
        // Block iframing for everything except /embed/*
        source: '/((?!embed).*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      {
        // Static assets in _next/static (immutable)
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // our own fonts: a changed file gets a new name
        source: '/fonts/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        // the every-bridge maps and the drawings change with a data release at most
        source: '/:dir(maps|diagrams)/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
      },
      {
        // Bridge pages are rendered on request (too many to build ahead); the edge keeps each for a day.
        // They change only with a deployment, and a deployment starts with an empty cache.
        source: '/bridge/:state/:id',
        headers: [{ key: 'Vercel-CDN-Cache-Control', value: 'max-age=86400, stale-while-revalidate=604800' }],
      },
      {
        // JSON data files (spatial index, etc.)
        source: '/spatial-index.json',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        // Sitemaps
        source: '/sitemap-index.xml',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, s-maxage=86400',
          },
        ],
      },
      {
        // Per-state sitemaps
        source: '/sitemap/bridges/:state',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, s-maxage=86400',
          },
        ],
      },
      {
        // API routes
        source: '/api/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600',
          },
        ],
      },
    ];
  },

  // Image optimization
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000,
    deviceSizes: [640, 750, 828, 1080, 1200],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
  },

  // Data files read at request time (not at build) have to be named here, or Vercel leaves them
  // out of the function. A missing entry shows up as 404s or empty tables in production only.
  outputFileTracingIncludes: {
    '/bridge/[state]': ['./data/records/*.json', './data/states/*.json', './data/meta/redirects.json', './data/meta/all_codes.json'],
    '/bridge/[state]/[id]': BRIDGE_FILES,
    '/bridge/[state]/[id]/opengraph-image': [...BRIDGE_FILES, './data/fonts/*.woff'],
    '/embed/bridge/[state]/[id]': BRIDGE_FILES,
    '/embed/state/[abbr]': ['./data/states/*.json', './data/geo/inkmaps.json'],
    '/state/[abbr]': [...BRIDGE_FILES, './data/near/by-state.json', './data/state-lists/*.json', './data/geo/*.json', './data/rankings/rankings_meta.json'],
    '/longest-bridges/[state]': [...BRIDGE_FILES, './data/state-lists/*.json', './data/crossings.json', './data/geo/*.json'],
    '/longest-bridges/[state]/opengraph-image': LIST_CARD,
    '/worst-bridges/[state]': [...BRIDGE_FILES, './data/inventory.json', './data/state-lists/*.json', './data/rankings/*.json', './data/geo/*.json'],
    '/worst-bridges/[state]/opengraph-image': LIST_CARD,
    '/covered-bridges/[state]': ['./data/covered.json', './data/covered-drives.json', './data/near/places.json', './data/states/*.json', './data/meta/*.json', './data/curated/*.json', './data/geo/*.json'],
    '/covered-bridges/[state]/opengraph-image': [...LIST_CARD, './data/covered.json'],
    '/covered-bridges/[state]/[county]': ['./data/covered.json', './data/covered-drives.json', './data/states/*.json', './data/meta/*.json', './data/curated/*.json'],
    '/covered-bridges/[state]/[county]/opengraph-image': [...LIST_CARD, './data/covered.json', './data/covered-drives.json'],
    '/rivers/[slug]/opengraph-image': [...LIST_CARD, './data/rivers/*.json'],
    '/famous-bridges/[slug]/opengraph-image': [...BRIDGE_FILES, './data/fonts/*.woff'],
    '/types-of-bridges/[type]/opengraph-image': [...BRIDGE_FILES, './data/types/*.json', './data/fonts/*.woff'],
    '/state/[abbr]/opengraph-image': ['./data/states/*.json', './data/state-lists/*.json', './data/cities/*.json', './data/curated/*.json', './data/meta/*.json', './data/fonts/*.woff'],
    '/city/[state]/[slug]': [...BRIDGE_FILES, './data/near/known.json', './data/near/by-state.json'],
    '/city/[state]/[slug]/opengraph-image': [...BRIDGE_FILES, './data/near/known.json', './data/near/by-state.json', './data/fonts/*.woff'],
    '/api/cities/[state]/[slug]/bridges': BRIDGE_FILES,
    '/api/bridges/state/[abbr]': ['./public/spatial-index.json', './data/meta/page-ids.json', './data/meta/bridge-names.json', './data/curated/*.json'],
    // the bridge finder reads only the files around the point asked for
    '/api/near': ['./data/near/cells/*.gz', './data/near/known.json', './data/meta/bridge-names.json', './data/meta/river-of.json', './data/curated/*.json'],
    '/bridges-near-me': [...BRIDGE_FILES, './data/near/known.json'],
    '/search': ['./data/near/known.json', './data/near/places.json', './data/near/zips.json', './data/famous.json', './data/meta/*.json', './data/curated/*.json', './data/states/*.json'],
    '/api/places': ['./data/near/places.json', './data/near/zips.json', './data/states/*.json'],
    // the old finder's address; pages cached before 2026-12-22 still call it
    '/api/bridges/nearby': ['./public/spatial-index.json', './data/meta/page-ids.json'],
  },

  // Compress responses
  compress: true,

  // Generate ETags for caching
  generateEtags: true,

  // Powered by header (disable for security)
  poweredByHeader: false,
};

export default nextConfig;
