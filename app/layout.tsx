import type { Metadata } from 'next';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Analytics from '@/components/Analytics';
import Clarity from '@/components/Clarity';
import { AdProvider, StickyFooterAd } from '@/components/ads';

// Look D type (DESIGN.md): Barlow for text, Barlow Condensed for headings and numbers, declared in
// globals.css. The four that the first screen is set in are asked for ahead, or lines break anew when
// they arrive; the fifth (500, the menu) comes when needed.
const FIRST_FONTS = ['/fonts/barlow-400.woff2', '/fonts/barlow-condensed-700.woff2', '/fonts/barlow-600.woff2', '/fonts/barlow-condensed-600.woff2'];

// Canonical domain is www.bridgereport.org (not non-www)
const CANONICAL_DOMAIN = 'https://www.bridgereport.org';

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_DOMAIN),
  title: {
    default: 'BridgeReport.org — America\'s 624,193 Highway Bridges',
    template: '%s | BridgeReport.org',
  },
  description: 'Condition ratings, size, age and traffic for every US highway bridge in the 2025 National Bridge Inventory, by state, city and bridge.',
  authors: [{ name: 'Marko Visic', url: `${CANONICAL_DOMAIN}/about` }],
  creator: 'Marko Visic',
  publisher: 'BridgeReport.org',
  // No canonical here: every page sets its own. A default of '/' was inherited by 404s and
  // noindexed pages, which told Google they were copies of the homepage.
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: CANONICAL_DOMAIN,
    siteName: 'BridgeReport.org',
    title: 'BridgeReport.org — America\'s 624,193 Highway Bridges',
    description: 'Condition ratings, size, age and traffic for every US highway bridge in the 2025 National Bridge Inventory, by state, city and bridge.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'BridgeReport.org - America\'s Bridge Infrastructure Data',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BridgeReport.org — America\'s 624,193 Highway Bridges',
    description: 'Condition ratings for every US highway bridge in the 2025 National Bridge Inventory.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'google12f8c2f9c03913a3',
    other: {
      'msvalidate.01': ['25FEF679FDC5F0B6D248CF985B524BA1', '57C407E8336C4915E2D28EEA649C8078'],
    },
  },
};

// Site-wide entities, linked by stable @id so page graphs reference them
// (`author: { '@id': 'https://www.bridgereport.org/#author' }`) instead of redeclaring them.
function SiteWideJsonLd() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${CANONICAL_DOMAIN}/#organization`,
        name: 'BridgeReport.org',
        legalName: 'Moving Data Systems d.o.o.',
        url: CANONICAL_DOMAIN,
        logo: {
          '@type': 'ImageObject',
          '@id': `${CANONICAL_DOMAIN}/#logo`,
          url: `${CANONICAL_DOMAIN}/logo.png`,
          contentUrl: `${CANONICAL_DOMAIN}/logo.png`,
          width: 512,
          height: 512,
          caption: 'BridgeReport.org',
        },
        address: { '@type': 'PostalAddress', streetAddress: 'Smolnik 62', postalCode: '2342', addressLocality: 'Ruse', addressCountry: 'SI' },
        contactPoint: { '@type': 'ContactPoint', contactType: 'data corrections', url: `${CANONICAL_DOMAIN}/contact` },
        founder: { '@id': `${CANONICAL_DOMAIN}/#author` },
        description: 'Publishes the federal National Bridge Inventory as pages for every state, place and long bridge in the United States.',
      },
      {
        '@type': 'Person',
        '@id': `${CANONICAL_DOMAIN}/#author`,
        name: 'Marko Visic',
        url: `${CANONICAL_DOMAIN}/about`,
        alumniOf: { '@type': 'CollegeOrUniversity', name: 'University of Ljubljana' },
        hasCredential: [
          { '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: 'BSc Physics' },
          { '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: 'MPharm' },
        ],
        knowsAbout: ['National Bridge Inventory', 'public infrastructure data', 'data visualization', 'physics'],
        sameAs: ['https://www.linkedin.com/in/marko-visic/'],
      },
      {
        '@type': 'WebSite',
        '@id': `${CANONICAL_DOMAIN}/#website`,
        url: CANONICAL_DOMAIN,
        name: 'BridgeReport.org',
        alternateName: ['Bridge Report', 'BridgeReport'],
        inLanguage: 'en-US',
        description: 'Condition ratings for every US highway bridge in the 2025 National Bridge Inventory.',
        publisher: { '@id': `${CANONICAL_DOMAIN}/#organization` },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {FIRST_FONTS.map((href) => (
          <link key={href} rel="preload" as="font" type="font/woff2" href={href} crossOrigin="anonymous" />
        ))}
        <Analytics />
        <SiteWideJsonLd />
      </head>
      <body className="min-h-screen flex flex-col">
        <AdProvider>
          <Header />
          <main className="flex-grow">
            {children}
          </main>
          <Footer />
          <StickyFooterAd />
        </AdProvider>
        <Clarity />
      </body>
    </html>
  );
}
