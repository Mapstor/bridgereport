import type { Metadata } from 'next';
import { getNational, formatNumber } from '@/lib/data';
import { BreadcrumbJsonLd } from '@/components/Breadcrumbs';
import { PageHead, Band, TitleBlock, TextLink } from '@/components/look/Sheet';

const URL = 'https://www.bridgereport.org/about';

export const metadata: Metadata = {
  title: { absolute: 'About BridgeReport.org — Who Runs It and Where the Data Comes From' },
  description:
    'BridgeReport.org publishes the federal National Bridge Inventory as pages for every state, place and long bridge. Run by Marko Visic, Moving Data Systems d.o.o.',
  alternates: { canonical: URL },
  openGraph: {
    title: 'About BridgeReport.org',
    description: 'Who runs BridgeReport.org, where its data comes from and how to report an error.',
    type: 'website',
    url: URL,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'About BridgeReport.org' }],
  },
};

function JsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    url: URL,
    name: 'About BridgeReport.org',
    publisher: {
      '@type': 'Organization',
      name: 'Moving Data Systems d.o.o.',
      address: { '@type': 'PostalAddress', streetAddress: 'Smolnik 62', postalCode: '2342', addressLocality: 'Ruse', addressCountry: 'SI' },
      founder: {
        '@type': 'Person',
        name: 'Marko Visic',
        url: URL,
        alumniOf: { '@type': 'CollegeOrUniversity', name: 'University of Ljubljana' },
        hasCredential: [
          { '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: 'BSc Physics' },
          { '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: 'MPharm' },
        ],
        knowsAbout: ['National Bridge Inventory', 'public infrastructure data', 'data visualization', 'physics'],
        sameAs: ['https://www.linkedin.com/in/marko-visic/'],
      },
    },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

export default function AboutPage() {
  const national = getNational();
  const crumbs = [{ label: 'Home', href: '/' }, { label: 'About' }];
  return (
    <>
      <BreadcrumbJsonLd items={crumbs} />
      <JsonLd />
      <PageHead
        crumbs={crumbs}
        title={<>BridgeReport.org turns the federal bridge inventory into pages anyone can read.</>}
        lede={
          <p className="m-0">
            Every state, place and long bridge gets a page drawn from the 2025 National Bridge Inventory: {national ? formatNumber(national.total) : 'over 620,000'} highway
            bridges and their latest inspection ratings.
          </p>
        }
      />

      <Band title="Who runs it">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            BridgeReport.org is built and run by <strong className="text-ink">Marko Visic</strong> (BSc Physics and MPharm, University of Ljubljana) through his
            company, Moving Data Systems d.o.o., Smolnik 62, 2342 Ruse, Slovenia. He builds data and mapping sites from public datasets.{' '}
            <a
              href="https://www.linkedin.com/in/marko-visic/"
              rel="me noopener"
              target="_blank"
              className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil"
            >
              Marko Visic on LinkedIn
            </a>
          </p>
          <p className="m-0">
            The site is independent. It is not affiliated with the Federal Highway Administration, any state department of transportation or any engineering
            firm. The ratings are the inspectors&apos;; the drawings, maps and rankings are ours.
          </p>
        </div>
      </Band>

      <Band title="Where the data comes from">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            The National Bridge Inventory is kept by the Federal Highway Administration. States, federal agencies and tribes file a record for every public
            highway bridge with an opening longer than 20 feet: where it is, what it is built of, how much traffic it carries and how inspectors rated its deck, superstructure and substructure. The
            inspection program dates from the National Bridge Inspection Standards of 1971, set after the Silver Bridge between West Virginia and Ohio
            collapsed in 1967.
          </p>
          <p className="m-0">
            This site uses the 2025 release, as published by the Bureau of Transportation Statistics (data as of June 20, 2025); see the{' '}
            <TextLink href="/methodology#corrections">corrections note</TextLink> for how it changed. Place names and county codes come from the U.S. Census
            Bureau. Every figure on a page is read from these records, and each page names the release it reads.
          </p>
        </div>
      </Band>

      <Band title="How this site is made">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            Scripts read the bridge figures from the inventory records. The page text is drafted with AI assistance and edited against the data, every
            outside fact is checked against a primary source named on the{' '}
            <TextLink href="/methodology">methodology page</TextLink>, and Marko decides what the site covers and approves each page before it goes live.
          </p>
        </div>
      </Band>

      <Band title="Errors and questions">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            If a figure looks wrong, send the page address and what you expected to <TextLink href="mailto:info@bridgereport.org">info@bridgereport.org</TextLink>.
            Inventory errors are filed by the states, so some can only be corrected at the source; we say so when that is the case.
          </p>
          <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
            <TextLink href="/methodology">Methodology</TextLink>
            <TextLink href="/contact">Contact</TextLink>
            <TextLink href="/privacy">Privacy</TextLink>
            <TextLink href="/terms">Terms</TextLink>
          </p>
        </div>
      </Band>

      <TitleBlock drawing="About BridgeReport.org" sheet="—" scale="—" />
    </>
  );
}
