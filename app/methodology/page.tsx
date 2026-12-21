import type { Metadata } from 'next';
import { getNational, formatNumber, formatPct } from '@/lib/data';
import { PageHead, tableClass } from '@/components/look/Sheet';
import { RatingRuler } from '@/components/look/Ratings';
import Link from '@/components/Link';

const H2 = 'm-0 mb-5 border-t-2 border-ink pt-8 font-cond text-[32px] font-bold leading-tight md:text-[36px]';
const H3 = 'mb-3 mt-8 font-cond text-[24px] font-bold';
const BODY =
  'flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6';
const A = 'text-ink underline decoration-1 underline-offset-2 hover:text-pencil';
const TOC: [string, string][] = [
  ['data-sources', 'Data sources'],
  ['nbi-overview', 'How the inventory began and what it covers'],
  ['condition-ratings', 'Condition ratings'],
  ['classification', 'Good, fair and poor'],
  ['structurally-deficient', 'Structurally deficient'],
  ['data-processing', 'How we process the records'],
  ['geographic-data', 'Places and positions'],
  ['corrections', 'Corrections'],
  ['statistics', 'Counts, shares and averages'],
  ['limitations', 'Limits of the data'],
  ['updates', 'Updates'],
  ['references', 'References'],
];

// Item 58-62 scale, worded after the FHWA Recording and Coding Guide
const SCALE: [number, string, string][] = [
  [9, 'Excellent', 'Excellent condition'],
  [8, 'Very good', 'No problems noted'],
  [7, 'Good', 'Some minor problems'],
  [6, 'Satisfactory', 'Structural elements show some minor deterioration'],
  [5, 'Fair', 'All primary structural elements are sound but may have minor section loss, cracking, spalling or scour'],
  [4, 'Poor', 'Advanced section loss, deterioration, spalling or scour'],
  [3, 'Serious', 'Section loss, deterioration, spalling or scour have seriously affected primary structural components; local failures are possible'],
  [2, 'Critical', 'Advanced deterioration of primary structural elements; unless closely monitored, the bridge may have to close until it is repaired'],
  [1, '"Imminent" failure', 'Major deterioration or section loss in critical components, or movement affecting stability; the bridge is closed, and repairs may return it to light service'],
  [0, 'Failed', 'Out of service, beyond corrective action'],
];

const REFS: [string, string, string][] = [
  ['https://www.fhwa.dot.gov/bridge/nbi.cfm', 'FHWA National Bridge Inventory', "the data, its yearly releases and FHWA's tables"],
  ['https://www.fhwa.dot.gov/bridge/mtguide.cfm', 'Recording and Coding Guide', 'what each field and code means'],
  ['https://www.ecfr.gov/current/title-23/chapter-I/subchapter-G/part-650/subpart-C', 'National Bridge Inspection Standards (23 CFR 650, subpart C)', 'the bridge definition and inspection intervals'],
  ['https://www.ecfr.gov/current/title-23/chapter-I/subchapter-E/part-490/subpart-D', 'Bridge condition measures (23 CFR 490, subpart D)', 'good, fair, poor and structurally deficient'],
  ['https://ngda-transportation-geoplatform.hub.arcgis.com/datasets/usdot::national-bridge-inventory', 'National Bridge Inventory in the National Transportation Atlas Database', 'the Bureau of Transportation Statistics copy of the 2025 release'],
  ['https://www.fhwa.dot.gov/highwayhistory/national_bridge_inspection_standards.cfm', 'FHWA Highway History: National Bridge Inspection Standards', 'the Silver Bridge and the 1971 standards'],
];

export const metadata: Metadata = {
  title: { absolute: 'Methodology: How BridgeReport Reads the National Bridge Inventory' },
  description: 'Where BridgeReport.org figures come from: the FHWA National Bridge Inventory, the 0–9 condition ratings, good, fair and poor, structurally deficient, and the checks on each list.',
  alternates: {
    canonical: 'https://www.bridgereport.org/methodology',
  },
  openGraph: {
    title: 'Data Methodology - BridgeReport.org',
    description: 'Where BridgeReport.org figures come from: the FHWA National Bridge Inventory, the 0–9 condition ratings, good, fair and poor, structurally deficient, and the checks on each list.',
    url: 'https://www.bridgereport.org/methodology',
    type: 'article',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Data Methodology - BridgeReport.org',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Data Methodology - BridgeReport.org',
    description: 'Where BridgeReport.org figures come from: the FHWA National Bridge Inventory, the 0–9 condition ratings, good, fair and poor, structurally deficient, and the checks on each list.',
    images: ['/og-image.png'],
  },
};

function MethodologyJsonLd() {
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://www.bridgereport.org',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Methodology',
        item: 'https://www.bridgereport.org/methodology',
      },
    ],
  };

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    '@id': 'https://www.bridgereport.org/methodology',
    headline: 'Data Methodology - BridgeReport.org',
    description: 'Where BridgeReport.org figures come from: the FHWA National Bridge Inventory, the 0–9 condition ratings, good, fair and poor, structurally deficient, and the checks on each list.',
    url: 'https://www.bridgereport.org/methodology',
    author: { '@id': 'https://www.bridgereport.org/#organization' },
    publisher: { '@id': 'https://www.bridgereport.org/#organization' },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': 'https://www.bridgereport.org/methodology',
    },
    about: [
      { '@type': 'Thing', name: 'National Bridge Inventory' },
      { '@type': 'Thing', name: 'Bridge Inspection' },
      { '@type': 'Thing', name: 'Infrastructure Data' },
    ],
    isPartOf: { '@id': 'https://www.bridgereport.org/#website' },
  };

  const datasetSchema = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: 'BridgeReport.org Bridge Data',
    description: 'Condition, size, age and traffic of US highway bridges, read from the FHWA National Bridge Inventory.',
    url: 'https://www.bridgereport.org',
    license: 'https://www.usa.gov/government-works',
    creator: {
      '@type': 'Organization',
      name: 'BridgeReport.org',
    },
    distribution: {
      '@type': 'DataDownload',
      encodingFormat: 'text/html',
      contentUrl: 'https://www.bridgereport.org',
    },
    temporalCoverage: '2025',
    spatialCoverage: {
      '@type': 'Place',
      name: 'United States',
    },
    variableMeasured: [
      {
        '@type': 'PropertyValue',
        name: 'Bridge Condition Rating',
        description: 'Condition ratings for deck, superstructure, and substructure on a 0-9 scale',
      },
      {
        '@type': 'PropertyValue',
        name: 'Bridge Classification',
        description: 'Good, Fair, or Poor classification based on lowest component rating',
      },
    ],
    isBasedOn: {
      '@type': 'Dataset',
      name: 'National Bridge Inventory',
      url: 'https://www.fhwa.dot.gov/bridge/nbi.cfm',
      creator: {
        '@type': 'GovernmentOrganization',
        name: 'Federal Highway Administration',
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetSchema) }}
      />
    </>
  );
}

export default function MethodologyPage() {
  const national = getNational()!;
  return (
    <>
      <MethodologyJsonLd />
      <main className="min-h-screen bg-white">
        <PageHead
          crumbs={[{ label: 'Home', href: '/' }, { label: 'Methodology' }]}
          title={<>Every figure on this site comes from the federal National Bridge Inventory. Here is how we read it.</>}
          lede={
            <p className="m-0">
              Inspectors score each bridge&apos;s deck, superstructure and substructure from 0 to 9. A bridge takes the lowest score: 7–9 good, 5–6
              fair, 4 or lower poor. Of {formatNumber(national.total)} highway bridges, {formatNumber(national.poor)} ({formatPct(national.poorPct)}) are poor.
            </p>
          }
       >
          <RatingRuler distribution={national.ratingDistribution} label="Bar chart of US highway bridges by lowest condition rating from 0 to 9" />
        </PageHead>

        <nav aria-label="Contents" className="border-t-2 border-ink">
          <div className="mx-auto max-w-[1180px] px-6 py-8">
            <h2 className="m-0 mb-3 font-cond text-[26px] font-bold">Contents</h2>
            <ol className="m-0 grid grid-cols-1 gap-x-10 gap-y-1.5 pl-6 text-lg md:grid-cols-2">
              {TOC.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className={A}>
                    {label}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

      {/* Content */}
      <article className="mx-auto max-w-[1180px] px-6 pb-12 [&>*]:max-w-[860px]">
        <section id="data-sources" className="mb-12 scroll-mt-24">
          <h2 className={H2}>Data sources</h2>
          <div className={BODY}>
            <p>
              The National Bridge Inventory (NBI) is kept by the Federal Highway Administration (FHWA). States, federal agencies and tribal governments
              submit their bridge records to it every year under the National Bridge Inspection Standards. A highway bridge, in the federal definition, is
              a structure carrying a public road over an obstruction with an opening of more than 20 feet measured along the center of the roadway.
            </p>
            <p>
              This site uses the 2025 release, the latest FHWA has published, as served by the Bureau of Transportation Statistics in the National
              Transportation Atlas Database (data as of June 20, 2025). It lists {formatNumber(national.total)} highway bridges. Guam did not submit data
              for 2025, so Guam has no pages here.
            </p>
            <h3 className={H3}>Other sources</h3>
            <ul>
              <li>
                The FHWA Recording and Coding Guide gives the meaning of every coded field. We use it to turn codes into words: materials, designs, owners
                and historic status.
              </li>
              <li>The U.S. Census Bureau supplies the place and county names behind the FIPS codes in each record.</li>
            </ul>
          </div>
        </section>

        <section id="nbi-overview" className="mb-12 scroll-mt-24">
          <h2 className={H2}>How the inventory began and what it covers</h2>
          <div className={BODY}>
            <p>
              On December 15, 1967, the Silver Bridge, which carried U.S. 35 over the Ohio River between Point Pleasant, West Virginia, and Gallipolis,
              Ohio, collapsed in rush-hour traffic and 46 people died. The Federal-Aid Highway Act of 1968 called for national inspection standards, and
              FHWA issued the National Bridge Inspection Standards on April 27, 1971. The inventory is the record of those inspections.
            </p>
            <h3 className={H3}>In the inventory</h3>
            <ul>
              <li>Bridges on public roads, whoever owns them: state, county, city, federal agency or tribe</li>
              <li>Bridges over water, roads, railroads and anything else, as long as the opening is more than 20 feet</li>
              <li>Culverts and groups of pipes that together make an opening of that size</li>
            </ul>
            <h3 className={H3}>Not in the inventory</h3>
            <ul>
              <li>Shorter structures</li>
              <li>Bridges on private roads</li>
              <li>Bridges that carry only trains or only people on foot</li>
            </ul>
            <h3 className={H3}>How often bridges are inspected</h3>
            <p>
              The current inspection standards (23 CFR 650.311, revised in 2022) set these intervals:
            </p>
            <ul>
              <li>Routine inspection at least every 24 months</li>
              <li>Every 12 months when the deck, superstructure, substructure or culvert is rated 3 or lower</li>
              <li>
                Up to 48 months for bridges that meet a list of criteria, including ratings of 6 or higher, under a written policy the agency files with
                FHWA; up to 72 months under a risk-based method that FHWA must approve
              </li>
              <li>Underwater inspection of parts below water at least every 60 months</li>
              <li>
                Bridges with nonredundant steel tension members (formerly called fracture-critical) at least every 24 months, every 12 months when those
                members are rated 4 or lower
              </li>
            </ul>
          </div>
        </section>

        <section id="condition-ratings" className="mb-12 scroll-mt-24">
          <h2 className={H2}>Condition ratings</h2>
          <div className={BODY}>
            <p>
              Inspectors rate the deck, the superstructure and the substructure of each bridge, or the culvert as a whole, on the 0–9 scale of the
              Coding Guide. A rating is the inspector&apos;s judgment of what they see, backed by tests where needed.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className={tableClass}>
                <thead>
                  <tr>
                    <th scope="col">Rating</th>
                    <th scope="col">Coding Guide&apos;s word</th>
                    <th scope="col">What it means</th>
                  </tr>
                </thead>
                <tbody>
                  {SCALE.map(([r, word, text]) => (
                    <tr key={r}>
                      <td className={`font-bold ${r <= 4 ? 'text-pencil' : r <= 6 ? 'text-ink-2' : ''}`}>{r}</td>
                      <td>{word}</td>
                      <td>{text}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3 className={H3}>What is rated</h3>
            <ul>
              <li><strong>Deck (item 58):</strong> the slab that carries traffic, with its wearing surface</li>
              <li><strong>Superstructure (item 59):</strong> what holds the deck up: girders, beams, trusses, arches, floor systems</li>
              <li><strong>Substructure (item 60):</strong> what carries the superstructure to the ground: abutments, piers, caps and footings</li>
              <li><strong>Culvert (item 62):</strong> one rating for a culvert, in place of the other three</li>
            </ul>
          </div>
        </section>

        <section id="classification" className="mb-12 scroll-mt-24">
          <h2 className={H2}>Good, fair and poor</h2>
          <div className={BODY}>
            <p>
              A bridge takes its lowest rating among deck, superstructure and substructure (a culvert takes its culvert rating). FHWA&apos;s bridge
              condition rule (23 CFR 490.409, published January 18, 2017) sorts that rating into three classes, and this site uses them unchanged:
            </p>
            <ul>
              <li><strong>Good:</strong> 7, 8 or 9</li>
              <li><strong>Fair:</strong> 5 or 6</li>
              <li><strong>Poor:</strong> 4 or lower</li>
            </ul>
            <h3 className={H3}>Poor does not by itself mean unsafe</h3>
            <p>
              A poor rating says an element has deteriorated. It does not say the bridge will fail. Under the inspection standards, a bridge that cannot
              safely carry legal loads must be posted for lower loads or closed, and bridges rated 3 or lower are inspected at least once a year.
            </p>
          </div>
        </section>

        <section id="structurally-deficient" className="mb-12 scroll-mt-24">
          <h2 className={H2}>Structurally deficient</h2>
          <div className={BODY}>
            <p>
              Since January 1, 2018, FHWA calls a bridge structurally deficient when its deck, superstructure, substructure or culvert is rated 4 or
              lower, the same test as poor. Before 2018 the term also took in bridges whose structural evaluation (item 67) or waterway adequacy (item
              71) was rated 2 or lower, so older reports count more structurally deficient bridges. This site uses the current definition.
            </p>
          </div>
        </section>

        <section id="data-processing" className="mb-12 scroll-mt-24">
          <h2 className={H2}>How we process the records</h2>
          <div className={BODY}>
            <ol>
              <li>Read every highway bridge record of the release from the Bureau of Transportation Statistics copy, which carries FHWA&apos;s field names and codes.</li>
              <li>Turn codes into words with the Coding Guide: material, design, owner, historic status.</li>
              <li>Take each bridge&apos;s lowest rating and its good, fair or poor class.</li>
              <li>
                Convert lengths, spans and widths from metres to feet. Load ratings stay in metric tons, as filed, with US tons alongside.
              </li>
              <li>Add up counts, shares and averages for the nation, each state, county and place.</li>
              <li>Build the lists, with the checks below.</li>
            </ol>
            <h3 className={H3}>Checks on the lists</h3>
            <ul>
              <li>Longest bridges leave out culverts; longest spans leave out floating bridges.</li>
              <li>
                Busiest bridges leave out the placeholder count 999,999 and any count above 57,600 vehicles a day per lane on the bridge: a freeway lane
                at capacity carries about 2,400 vehicles an hour (the Highway Capacity Manual&apos;s base capacity), and 24 hours of that is 57,600.
              </li>
              <li>
                Oldest and historic bridges leave out records whose year built comes before their material was used for bridges here: steel or concrete
                before 1870, prestressed concrete before 1940.
              </li>
            </ul>
            <p>Apart from those checks, records are shown as filed. We do not edit single records; errors go back to the state that filed them.</p>
          </div>
        </section>

        <section id="geographic-data" className="mb-12 scroll-mt-24">
          <h2 className={H2}>Places and positions</h2>
          <div className={BODY}>
            <p>Each record carries a latitude and longitude, which we map as filed; some are approximate, and records without one are not mapped.</p>
            <p>
              Records name their state, county and place by FIPS code: 2 digits for the state (06 is California), 3 more for the county (06037 is Los
              Angeles County) and 5 for a place. We show Census names without the type suffix (&quot;Los Angeles city&quot; becomes Los Angeles). Some
              places are Census Designated Places, statistical areas rather than towns with a government, and many bridges sit outside any named place.
            </p>
          </div>
        </section>

        <section id="corrections" className="mb-12 scroll-mt-24">
          <h2 className={H2}>Corrections</h2>
          <div className={BODY}>
            <p>
              <strong>December 2026: moved to the 2025 release.</strong> Every page now reads the 2025 release; until then most pages read the 2024
              release. The parser now reads positions and dimensions correctly from the start, keeps years built before 1801 (it used to drop them, so
              the oldest bridge showed as 1801 instead of 1697) and leaves the placeholder traffic count 999,999 out of averages. Pages of bridges that
              left the inventory point to their replacement where there is a clear one: a structure new in 2025 in the same county over the same
              feature. Bridges that had a page and are on no list now keep their page.
            </p>
            <p>
              <strong>December 16, 2026.</strong> The national lists of the busiest, oldest, historic and worst-condition bridges published on December
              15 were built from the 2025 release, and their pages said 2024. They now name the 2025 release. The December 14 note below also called the
              Bureau of Transportation Statistics data the 2024 release; it is the 2025 release.
            </p>
            <p>
              <strong>December 14, 2026.</strong> Our first processing of the 2024 inventory read two fields wrongly. Latitude and longitude seconds are
              filed with two decimal places (SSss), and we read them as whole seconds, which placed bridges up to about 1.6 degrees from their true
              position. Lengths, spans, widths and load ratings in the delimited file are already in metres, and we divided them by ten again. We replaced
              those fields with the values in the 2025 release as published by the Bureau of Transportation Statistics (National Transportation Atlas
              Database), recomputed every average and ranking that depends on them, and removed records that do not belong in a list (culverts from the
              longest bridges, floating bridges from the longest spans).
            </p>
            <p>
              Records missing from that release keep their corrected dimensions but no map position, rather than a position that could be miles out.
              Earlier versions of bridge pages also showed a five-year condition trend that was estimated, not read from past inventories; it has been
              removed.
            </p>
          </div>
        </section>

        <section id="statistics" className="mb-12 scroll-mt-24">
          <h2 className={H2}>Counts, shares and averages</h2>
          <div className={BODY}>
            <ul>
              <li>Counts of all bridges and of good, fair and poor bridges, for the nation, each state, county and place</li>
              <li>Shares of each class, rounded to one decimal place</li>
              <li>Average year built, leaving out records without one</li>
              <li>Average daily traffic, leaving out zeros, blanks and the placeholder 999,999</li>
              <li>Counts by material, design, owner, decade built and lowest rating</li>
            </ul>
            <p>
              The lists: states by share of bridges rated poor; the longest bridges, longest spans, busiest, oldest and historic bridges; bridges rated 0–3;
              covered bridges; and each state&apos;s bridges rated poor.
            </p>
          </div>
        </section>

        <section id="limitations" className="mb-12 scroll-mt-24">
          <h2 className={H2}>Limits of the data</h2>
          <div className={BODY}>
            <ul>
              <li>
                A record can be up to two years old when the release comes out, longer for bridges on extended inspection cycles. A bridge may have been
                repaired, replaced or closed since.
              </li>
              <li>Ratings are judgments; two inspectors can rate the same element differently, and states differ in practice.</li>
              <li>
                Some fields are filed wrong. The busiest bridges and the oldest years show it: counts above what a lane can carry, and the year 1850 filed
                far more often than the years around it.
              </li>
              <li>Some fields are blank for many bridges, and some positions are approximate.</li>
            </ul>
          </div>
        </section>

        <section id="updates" className="mb-12 scroll-mt-24">
          <h2 className={H2}>Updates</h2>
          <div className={BODY}>
            <p>
              FHWA publishes each year&apos;s data by June 15. When we move to a new release, we say so here and on the pages it changes. We do not
              edit single records between releases.
            </p>
          </div>
        </section>

        <section id="references" className="mb-12 scroll-mt-24">
          <h2 className={H2}>References</h2>
          <div className={BODY}>
            <ul>
              {REFS.map(([href, name, what]) => (
                <li key={href}>
                  <a href={href} target="_blank" rel="noopener noreferrer" className={A}>
                    {name}
                  </a>
                  : {what}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-12 border-t-2 border-ink pt-8">
          <h2 className="m-0 mb-3 font-cond text-[28px] font-bold">Questions about the data</h2>
          <p className="mb-4 text-lg text-ink-2">Send the page address and your question.</p>
          <Link href="/contact" className="font-cond text-[22px] font-bold text-ink underline decoration-1 underline-offset-4 hover:text-pencil">
            Contact
          </Link>
        </section>
      </article>
      </main>
    </>
  );
}
