import type { Metadata } from 'next';
import { getNational, formatNumber, formatPct } from '@/lib/data';
import { PageHead, tableClass } from '@/components/look/Sheet';
import { RatingRuler } from '@/components/look/Ratings';
import Link from 'next/link';

export const metadata: Metadata = {
  title: { absolute: 'Data Methodology — How BridgeReport Sources NBI Inspection Data' },
  description: 'Detailed explanation of BridgeReport.org data sources, processing methodology, condition ratings, and how we present bridge infrastructure information.',
  alternates: {
    canonical: 'https://www.bridgereport.org/methodology',
  },
  openGraph: {
    title: 'Data Methodology - BridgeReport.org',
    description: 'Detailed explanation of BridgeReport.org data sources, processing methodology, condition ratings, and how we present bridge infrastructure information.',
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
    description: 'Detailed explanation of BridgeReport.org data sources, processing methodology, condition ratings, and how we present bridge infrastructure information.',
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
    description: 'Detailed explanation of BridgeReport.org data sources, processing methodology, condition ratings, and how we present bridge infrastructure information.',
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
    description: 'Comprehensive bridge condition data derived from the National Bridge Inventory (NBI), covering over 623,000 highway bridges in the United States.',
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
    temporalCoverage: '2020/2024',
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
              <li><a href="#data-sources" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Data Sources</a></li>
              <li><a href="#nbi-overview" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">National Bridge Inventory Overview</a></li>
              <li><a href="#condition-ratings" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Condition Ratings Explained</a></li>
              <li><a href="#classification" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Good/Fair/Poor Classification</a></li>
              <li><a href="#structurally-deficient" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Structurally Deficient Definition</a></li>
              <li><a href="#data-processing" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Data Processing Pipeline</a></li>
              <li><a href="#geographic-data" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Geographic Data Processing</a></li>
              <li><a href="#statistics" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Statistics and Aggregations</a></li>
              <li><a href="#limitations" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Data Limitations</a></li>
              <li><a href="#updates" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Update Schedule</a></li>
              <li><a href="#corrections" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">Corrections</a></li>
              <li><a href="#references" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">References and Resources</a></li>
            </ol>
          </div>
        </nav>

      {/* Content */}
      <article className="mx-auto max-w-[1180px] px-6 pb-12 [&>*]:max-w-[860px]">
        {/* Data Sources */}
        <section id="data-sources" className="mb-12 scroll-mt-24">
          <h2 className="m-0 mb-5 border-t-2 border-ink pt-8 font-cond text-[32px] font-bold leading-tight md:text-[36px]">Data Sources</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              BridgeReport.org aggregates data from multiple authoritative government sources to provide comprehensive bridge infrastructure information. Our primary data sources include:
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">National Bridge Inventory (NBI)</h3>
            <p>
              The National Bridge Inventory is our primary data source and serves as the foundation for all bridge information on this website. The NBI is maintained by the Federal Highway Administration (FHWA), a division of the U.S. Department of Transportation. It contains detailed records for every highway bridge in the United States with a span of more than 20 feet that is located on a public road.
            </p>
            <p>
              The NBI includes information on approximately 623,000 bridges and is updated annually based on inspection data submitted by all 50 states, the District of Columbia, and Puerto Rico. Each record contains over 100 data fields covering bridge identification, location, physical characteristics, condition ratings, traffic data, and maintenance information.
            </p>
            <p>
              <strong>Source URL:</strong>{' '}
              <a href="https://www.fhwa.dot.gov/bridge/nbi.cfm" target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
                https://www.fhwa.dot.gov/bridge/nbi.cfm
              </a>
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">U.S. Census Bureau</h3>
            <p>
              We supplement NBI data with geographic information from the U.S. Census Bureau. This includes official place names (cities, towns, Census Designated Places), FIPS codes for geographic identification, county boundaries, and population data. Census data helps us associate bridges with recognizable places and provide demographic context.
            </p>
            <p>
              <strong>Source URL:</strong>{' '}
              <a href="https://www.census.gov/data.html" target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
                https://www.census.gov/data.html
              </a>
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">FHWA Recording and Coding Guide</h3>
            <p>
              The FHWA Recording and Coding Guide for the Structure Inventory and Appraisal of the Nation&apos;s Bridges provides the official definitions and codes used in the NBI. We use this guide to translate numeric codes into human-readable descriptions for materials, design types, ownership, and other categorical fields.
            </p>
            <p>
              <strong>Source URL:</strong>{' '}
              <a href="https://www.fhwa.dot.gov/bridge/mtguide.cfm" target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
                https://www.fhwa.dot.gov/bridge/mtguide.cfm
              </a>
            </p>
          </div>
        </section>

        {/* NBI Overview */}
        <section id="nbi-overview" className="mb-12 scroll-mt-24">
          <h2 className="m-0 mb-5 border-t-2 border-ink pt-8 font-cond text-[32px] font-bold leading-tight md:text-[36px]">National Bridge Inventory Overview</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Historical Background</h3>
            <p>
              The National Bridge Inventory was established following the tragic collapse of the Silver Bridge on December 15, 1967. The Silver Bridge, which connected Point Pleasant, West Virginia, to Gallipolis, Ohio, collapsed during rush hour, resulting in 46 deaths. The disaster revealed that many bridges across the nation had not been systematically inspected or maintained.
            </p>
            <p>
              In response, Congress passed the Federal-Aid Highway Act of 1968, which mandated the creation of the National Bridge Inspection Standards (NBIS) and required all states to inventory and inspect their bridges on public roads. The first NBI data collection began in 1971, and the program has been continuously maintained and improved since then.
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">What&apos;s Included in the NBI</h3>
            <p>
              The NBI covers highway bridges that meet the following criteria:
            </p>
            <ul>
              <li>Located on a public road (federal, state, county, city, or other public authority)</li>
              <li>Has a span of at least 20 feet (measured along the centerline of the roadway)</li>
              <li>Carries vehicular traffic (not exclusively pedestrian or railroad, unless also carrying highway traffic)</li>
            </ul>
            <p>
              This includes bridges over waterways, other roads, railroads, and other features. Culverts (box structures that carry roads over waterways) are included when they have a clear span of 20 feet or more.
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">What&apos;s NOT Included</h3>
            <p>
              Several types of bridges are not included in the NBI:
            </p>
            <ul>
              <li>Bridges with spans less than 20 feet (estimated at 300,000+ nationwide)</li>
              <li>Bridges on private roads not open to public traffic</li>
              <li>Pedestrian-only bridges that do not carry vehicular traffic</li>
              <li>Railroad bridges that do not also carry highway traffic</li>
              <li>Bridges on federal lands managed under separate inspection programs (some National Park bridges, military installations, etc.)</li>
            </ul>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Inspection Requirements</h3>
            <p>
              Under the National Bridge Inspection Standards, each bridge in the NBI must be inspected at regular intervals by qualified inspectors:
            </p>
            <ul>
              <li><strong>Routine Inspections:</strong> At least once every 24 months for most bridges</li>
              <li><strong>Underwater Inspections:</strong> At least once every 60 months for bridges with underwater structural elements</li>
              <li><strong>Fracture-Critical Inspections:</strong> At least once every 24 months for bridges with fracture-critical members</li>
              <li><strong>Special Inspections:</strong> More frequent for bridges in poor condition or with known deficiencies</li>
            </ul>
            <p>
              States may request extended inspection intervals (up to 48 months) for bridges that meet certain criteria, though this requires FHWA approval.
            </p>
          </div>
        </section>

        {/* Condition Ratings */}
        <section id="condition-ratings" className="mb-12 scroll-mt-24">
          <h2 className="m-0 mb-5 border-t-2 border-ink pt-8 font-cond text-[32px] font-bold leading-tight md:text-[36px]">Condition Ratings Explained</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              Bridge inspectors assign condition ratings to key structural components using a standardized 0-9 scale defined by the FHWA. These ratings assess the physical condition of bridge elements based on visual inspection and, when appropriate, testing.
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">The 0-9 Rating Scale</h3>
            <div className="overflow-x-auto mt-4">
              <table className={tableClass}>
                <thead>
                  <tr>
                    <th scope="col">Rating</th>
                    <th scope="col">Condition</th>
                    <th scope="col">Description</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-bold">9</td>
                    <td>Excellent</td>
                    <td>No problems noted</td>
                  </tr>
                  <tr>
                    <td className="font-bold">8</td>
                    <td>Very Good</td>
                    <td>No problems noted</td>
                  </tr>
                  <tr>
                    <td className="font-bold">7</td>
                    <td>Good</td>
                    <td>Some minor problems noted</td>
                  </tr>
                  <tr>
                    <td className="font-bold text-ink-2">6</td>
                    <td>Satisfactory</td>
                    <td>Structural elements show some minor deterioration</td>
                  </tr>
                  <tr>
                    <td className="font-bold text-ink-2">5</td>
                    <td>Fair</td>
                    <td>All primary structural elements are sound but may have minor section loss, cracking, spalling, or scour</td>
                  </tr>
                  <tr>
                    <td className="font-bold text-pencil">4</td>
                    <td>Poor</td>
                    <td>Advanced section loss, deterioration, spalling, or scour</td>
                  </tr>
                  <tr>
                    <td className="font-bold text-pencil">3</td>
                    <td>Serious</td>
                    <td>Loss of section, deterioration, spalling, or scour have seriously affected primary structural components</td>
                  </tr>
                  <tr>
                    <td className="font-bold text-pencil">2</td>
                    <td>Critical</td>
                    <td>Advanced deterioration of primary elements. May need bridge closure until corrective action taken</td>
                  </tr>
                  <tr>
                    <td className="font-bold text-pencil">1</td>
                    <td>Imminent Failure</td>
                    <td>Major deterioration or section loss. Bridge may be closed or restricted to light traffic</td>
                  </tr>
                  <tr>
                    <td className="font-bold text-pencil">0</td>
                    <td>Failed</td>
                    <td>Out of service, beyond corrective action</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Components Rated</h3>
            <p>
              Inspectors rate the condition of four main structural components:
            </p>
            <ul>
              <li><strong>Deck (NBI Item 58):</strong> The riding surface of the bridge that directly carries traffic. This includes the wearing surface, deck membrane, and structural deck.</li>
              <li><strong>Superstructure (NBI Item 59):</strong> The structural components that support the deck and transfer loads to the substructure. This includes girders, beams, trusses, arches, and floor systems.</li>
              <li><strong>Substructure (NBI Item 60):</strong> The components that support the superstructure and transfer loads to the foundation. This includes abutments, piers, caps, and footings.</li>
              <li><strong>Culvert (NBI Item 62):</strong> For culvert-type structures (pipes or boxes), this single rating replaces deck, superstructure, and substructure ratings.</li>
            </ul>
          </div>
        </section>

        {/* Classification */}
        <section id="classification" className="mb-12 scroll-mt-24">
          <h2 className="m-0 mb-5 border-t-2 border-ink pt-8 font-cond text-[32px] font-bold leading-tight md:text-[36px]">Good/Fair/Poor Classification</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              BridgeReport.org uses the FHWA&apos;s official Good/Fair/Poor classification system, which was introduced in 2016 as part of performance-based planning requirements under MAP-21 and the FAST Act. This system provides a simplified, consistent way to communicate bridge conditions to the public and policymakers.
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Classification Method</h3>
            <p>
              The overall condition of a bridge is determined by the <strong>lowest rating</strong> among its primary structural components:
            </p>
            <ul>
              <li>For conventional bridges: The lowest of deck, superstructure, or substructure ratings</li>
              <li>For culverts: The culvert rating</li>
            </ul>
            <p>
              This lowest rating is then classified as follows:
            </p>

            <div className="not-prose grid gap-4 mt-6">
              <div className="border-l-4 border-ink pl-4">
                <div className="flex items-center">
                  <span className="mr-3 font-cond text-[26px] font-bold">Good</span>
                  <span className="text-[15px] text-ink-2">Ratings 7, 8, or 9</span>
                </div>
                <p className="mt-2">
                  The bridge is in good condition, functioning as designed with minimal or no deterioration. May have some minor problems that do not affect structural capacity or function.
                </p>
              </div>

              <div className="border-l-4 border-[#8a96a3] pl-4">
                <div className="flex items-center">
                  <span className="mr-3 font-cond text-[26px] font-bold text-ink-2">Fair</span>
                  <span className="text-[15px] text-ink-2">Ratings 5 or 6</span>
                </div>
                <p className="mt-2">
                  The bridge shows some deterioration but is fully functional. Primary structural elements are sound. The bridge may benefit from preventive maintenance or minor repairs.
                </p>
              </div>

              <div className="border-l-4 border-pencil pl-4">
                <div className="flex items-center">
                  <span className="mr-3 font-cond text-[26px] font-bold text-pencil">Poor</span>
                  <span className="text-[15px] text-pencil">Ratings 4 or below</span>
                </div>
                <p className="mt-2">
                  The bridge has one or more key structural elements in poor condition. Advanced deterioration is present. The bridge remains safe but warrants attention and may have load restrictions.
                </p>
              </div>
            </div>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Important Clarification: &quot;Poor&quot; Does Not Mean &quot;Unsafe&quot;</h3>
            <div className="mt-4 border-l-4 border-ink bg-[#f5f7f9] p-5">
              <p className="mb-2 font-semibold text-ink">
                FHWA notes that a bridge classed as poor or structurally deficient is not necessarily unsafe.
              </p>
              <p>
                Under the National Bridge Inspection Standards, a bridge that cannot safely carry legal loads must be load-posted or closed. Poor-rated bridges may be inspected more often than the usual 24 months and are typical candidates for repair or replacement.
              </p>
            </div>
          </div>
        </section>

        {/* Structurally Deficient */}
        <section id="structurally-deficient" className="mb-12 scroll-mt-24">
          <h2 className="m-0 mb-5 border-t-2 border-ink pt-8 font-cond text-[32px] font-bold leading-tight md:text-[36px]">Structurally Deficient Definition</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              &quot;Structurally Deficient&quot; is a historical classification that was the primary metric for bridge conditions before the Good/Fair/Poor system was introduced in 2016. We include this metric for continuity with historical reporting and because some government reports and media sources still use this term.
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Current Definition (Post-2018)</h3>
            <p>
              Under current FHWA standards, a bridge is classified as Structurally Deficient if it has a condition rating of <strong>4 or below</strong> for any of the following:
            </p>
            <ul>
              <li>Deck (NBI Item 58)</li>
              <li>Superstructure (NBI Item 59)</li>
              <li>Substructure (NBI Item 60)</li>
              <li>Culvert (NBI Item 62)</li>
            </ul>
            <p>
              This definition is essentially equivalent to the &quot;Poor&quot; classification in the Good/Fair/Poor system.
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Historical Definition (Pre-2018)</h3>
            <p>
              Prior to 2018, the Structurally Deficient classification also considered the Structural Evaluation and Deck Geometry ratings. The 2018 change narrowed the definition to focus solely on physical condition ratings, which is why you may see historical reports showing higher numbers of Structurally Deficient bridges than current data.
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Our Implementation</h3>
            <p>
              BridgeReport.org uses the current (post-2018) definition consistently across all data, including historical years. This provides apples-to-apples comparisons across years, though it means our historical Structurally Deficient counts may differ from reports that used the pre-2018 definition.
            </p>
          </div>
        </section>

        {/* Data Processing */}
        <section id="data-processing" className="mb-12 scroll-mt-24">
          <h2 className="m-0 mb-5 border-t-2 border-ink pt-8 font-cond text-[32px] font-bold leading-tight md:text-[36px]">Data Processing Pipeline</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              Our data processing pipeline transforms raw NBI data into the structured, accessible information presented on BridgeReport.org. This section describes each step in the process.
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Step 1: Data Acquisition</h3>
            <p>
              We download the complete National Bridge Inventory dataset from the FHWA website when new data is released, typically in the spring of each year for the previous calendar year&apos;s inspection data. The raw data is provided in delimited text format with fixed-width fields.
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Step 2: Data Parsing</h3>
            <p>
              We parse the raw NBI files according to the FHWA&apos;s Recording and Coding Guide specifications. Each field is extracted, validated against expected formats, and converted to appropriate data types (integers, decimals, strings, dates).
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Step 3: Data Validation</h3>
            <p>
              We perform validation checks on the parsed data:
            </p>
            <ul>
              <li>Geographic coordinates are checked for validity (within expected bounds)</li>
              <li>Condition ratings are verified to be within the 0-9 scale or valid N/A codes</li>
              <li>Year built dates are checked for reasonableness</li>
              <li>Required fields are checked for presence</li>
            </ul>
            <p>
              Records that fail validation are flagged but not removed, as anomalies may reflect genuine data issues that should be visible to users.
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Step 4: Code Translation</h3>
            <p>
              Numeric codes are translated to human-readable descriptions using lookup tables based on the Recording and Coding Guide:
            </p>
            <ul>
              <li>Material codes (1, 2, 3...) become &quot;Concrete&quot;, &quot;Concrete Continuous&quot;, &quot;Steel&quot;, etc.</li>
              <li>Design type codes become &quot;Slab&quot;, &quot;Stringer/Multi-beam&quot;, &quot;Girder&quot;, etc.</li>
              <li>Owner codes become &quot;State Highway Agency&quot;, &quot;County Highway Agency&quot;, etc.</li>
              <li>Historical significance codes become meaningful descriptions</li>
            </ul>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Step 5: Derived Calculations</h3>
            <p>
              We calculate derived fields not present in the raw data:
            </p>
            <ul>
              <li><strong>Lowest Rating:</strong> The minimum of deck, superstructure, and substructure ratings (or culvert rating)</li>
              <li><strong>Condition Category:</strong> Good/Fair/Poor classification based on lowest rating</li>
              <li><strong>Structurally Deficient:</strong> Boolean flag based on condition ratings</li>
              <li><strong>Unit Conversions:</strong> Metric measurements converted to imperial (feet) for U.S. audience</li>
              <li><strong>Age:</strong> Calculated from year built</li>
            </ul>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Step 6: Aggregation</h3>
            <p>
              We calculate aggregate statistics at multiple geographic levels:
            </p>
            <ul>
              <li>National totals and averages</li>
              <li>State-level summaries</li>
              <li>County-level summaries</li>
              <li>City-level summaries</li>
            </ul>
            <p>
              Aggregations include counts (total, good, fair, poor), percentages, averages (age, length, traffic), and distributions (by material, design, owner, decade built).
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Step 7: Output Generation</h3>
            <p>
              Processed data is output in optimized JSON format for web delivery. We generate separate files for each geographic unit (state, county, city) and for rankings/lists. This preprocessing approach allows fast page loads without database queries for most requests.
            </p>
          </div>
        </section>

        {/* Geographic Data */}
        <section id="geographic-data" className="mb-12 scroll-mt-24">
          <h2 className="m-0 mb-5 border-t-2 border-ink pt-8 font-cond text-[32px] font-bold leading-tight md:text-[36px]">Geographic Data Processing</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Coordinates</h3>
            <p>
              Bridge locations in the NBI are specified as latitude and longitude coordinates. We display these coordinates as provided in the NBI without modification. However, users should be aware that:
            </p>
            <ul>
              <li>Some coordinates are approximate, especially for older bridges</li>
              <li>Some coordinates may place bridges slightly off their actual location</li>
              <li>A small percentage of bridges have coordinates of 0,0 or other obviously incorrect values</li>
            </ul>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">FIPS Codes</h3>
            <p>
              We use Federal Information Processing Standards (FIPS) codes for geographic identification:
            </p>
            <ul>
              <li><strong>State FIPS (2 digits):</strong> Uniquely identifies each state (e.g., 06 = California)</li>
              <li><strong>County FIPS (5 digits):</strong> State FIPS + 3-digit county code (e.g., 06037 = Los Angeles County, CA)</li>
              <li><strong>Place FIPS (5 digits):</strong> Identifies cities, towns, and Census Designated Places within states</li>
            </ul>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Place Name Processing</h3>
            <p>
              The NBI uses Census FIPS place codes to identify the cities/places where bridges are located. We translate these codes to place names using Census Bureau data. Some considerations:
            </p>
            <ul>
              <li>Census place names include type suffixes (e.g., &quot;Los Angeles city&quot;, &quot;Lakewood CDP&quot;)</li>
              <li>We clean these names for display while preserving the official Census designation</li>
              <li>Some bridges are in unincorporated areas not associated with any named place</li>
              <li>Census Designated Places (CDPs) are statistical areas, not incorporated municipalities</li>
            </ul>
          </div>
        </section>

        {/* Trend Analysis */}
        <section id="corrections" className="mb-12 scroll-mt-24">
          <h2 className="m-0 mb-5 border-t-2 border-ink pt-8 font-cond text-[32px] font-bold leading-tight md:text-[36px]">Corrections</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              <strong>December 14, 2026.</strong> Our first processing of the 2024 inventory read two fields wrongly. Latitude and longitude seconds
              are filed with two decimal places (SSss), and we read them as whole seconds, which placed bridges up to about 1.6 degrees from their
              true position. Lengths, spans, widths and load ratings in the delimited file are already in metres, and we divided them by ten again.
              We replaced those fields with the same 2024 release as published by the Bureau of Transportation Statistics (National Transportation
              Atlas Database), recomputed every average and ranking that depends on them, and removed records that do not belong in a list
              (culverts from the longest bridges, floating bridges from the longest spans).
            </p>
            <p>
              Records missing from that release keep their corrected dimensions but no map position, rather than a position that could be miles out.
              Earlier versions of bridge pages also showed a five-year condition trend that was estimated, not read from past inventories; it has
              been removed.
            </p>
          </div>
        </section>

        {/* Statistics */}
        <section id="statistics" className="mb-12 scroll-mt-24">
          <h2 className="m-0 mb-5 border-t-2 border-ink pt-8 font-cond text-[32px] font-bold leading-tight md:text-[36px]">Statistics and Aggregations</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Counts and Percentages</h3>
            <p>
              We calculate the following counts and percentages at each geographic level:
            </p>
            <ul>
              <li><strong>Total Bridges:</strong> Count of all bridges in the NBI for that area</li>
              <li><strong>Good/Fair/Poor Counts:</strong> Number of bridges in each condition category</li>
              <li><strong>Good/Fair/Poor Percentages:</strong> Each count divided by total, rounded to one decimal place</li>
              <li><strong>Structurally Deficient:</strong> Count and percentage of SD bridges</li>
            </ul>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Averages</h3>
            <p>
              We calculate arithmetic means for:
            </p>
            <ul>
              <li><strong>Average Year Built:</strong> Mean of year built values (excluding nulls)</li>
              <li><strong>Average Length:</strong> Mean bridge length in feet</li>
              <li><strong>Average Daily Traffic (ADT):</strong> Mean of ADT values (excluding zeros and nulls)</li>
            </ul>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Distributions</h3>
            <p>
              We calculate distributions (counts by category) for:
            </p>
            <ul>
              <li>Material type (concrete, steel, wood, etc.)</li>
              <li>Design type (slab, beam, truss, arch, etc.)</li>
              <li>Owner (state, county, city, federal, private)</li>
              <li>Decade built (pre-1900, 1900s, 1910s, ... 2020s)</li>
              <li>Condition rating (0-9)</li>
            </ul>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Rankings</h3>
            <p>
              We generate various rankings including:
            </p>
            <ul>
              <li>States by Poor bridge percentage (best and worst)</li>
              <li>Longest bridges by total length</li>
              <li>Oldest bridges by year built</li>
              <li>Most trafficked bridges by ADT</li>
              <li>Historic bridges on the National Register</li>
            </ul>
          </div>
        </section>

        {/* Limitations */}
        <section id="limitations" className="mb-12 scroll-mt-24">
          <h2 className="m-0 mb-5 border-t-2 border-ink pt-8 font-cond text-[32px] font-bold leading-tight md:text-[36px]">Data Limitations</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              We believe in transparency about data limitations. Users should understand the following constraints when using BridgeReport.org:
            </p>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Data Currency</h3>
            <ul>
              <li>NBI data is typically released in spring for the previous calendar year</li>
              <li>Individual bridge inspections may have occurred up to 24 months before the data year</li>
              <li>Conditions may have changed significantly since the last inspection</li>
              <li>Bridges may have been repaired, rehabilitated, replaced, or closed since the data was collected</li>
            </ul>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Scope Limitations</h3>
            <ul>
              <li>Only bridges with spans ≥20 feet are included</li>
              <li>Only public road bridges are included</li>
              <li>An estimated 300,000+ smaller bridges are not in the NBI</li>
              <li>Some federal lands bridges may not be included</li>
            </ul>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Data Quality</h3>
            <ul>
              <li>Data quality varies by state and reporting year</li>
              <li>Some fields have significant missing data</li>
              <li>Geographic coordinates may be approximate</li>
              <li>Some coding errors exist in the source data</li>
            </ul>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Interpretation Cautions</h3>
            <ul>
              <li>Condition ratings are professional judgments, not absolute measurements</li>
              <li>The same condition may be rated differently by different inspectors</li>
              <li>Poor condition does not indicate imminent danger</li>
              <li>Comparisons between states may reflect different inspection practices</li>
            </ul>
          </div>
        </section>

        {/* Updates */}
        <section id="updates" className="mb-12 scroll-mt-24">
          <h2 className="m-0 mb-5 border-t-2 border-ink pt-8 font-cond text-[32px] font-bold leading-tight md:text-[36px]">Update Schedule</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <p>
              We update our data following this schedule:
            </p>
            <ul>
              <li><strong>Annual Full Update:</strong> When new NBI data is released (typically April-May for previous year&apos;s data)</li>
              <li><strong>Processing Time:</strong> Updates typically appear on the site within 2-4 weeks of FHWA release</li>
              <li><strong>Data Year Display:</strong> Each page shows the NBI data year to indicate currency</li>
            </ul>
            <p>
              We do not modify or update individual bridge records between annual releases, as this could create inconsistencies with the official NBI data.
            </p>
          </div>
        </section>

        {/* References */}
        <section id="references" className="mb-12 scroll-mt-24">
          <h2 className="m-0 mb-5 border-t-2 border-ink pt-8 font-cond text-[32px] font-bold leading-tight md:text-[36px]">References and Resources</h2>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-6">
            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Primary Sources</h3>
            <ul>
              <li>
                <a href="https://www.fhwa.dot.gov/bridge/nbi.cfm" target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
                  FHWA National Bridge Inventory
                </a>
                — Official NBI data downloads
              </li>
              <li>
                <a href="https://www.fhwa.dot.gov/bridge/mtguide.cfm" target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
                  Recording and Coding Guide
                </a>
                — Official field definitions and coding instructions
              </li>
              <li>
                <a href="https://www.fhwa.dot.gov/bridge/nbis.cfm" target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
                  National Bridge Inspection Standards
                </a>
                — Inspection requirements and procedures
              </li>
            </ul>

            <h3 className="mb-3 mt-8 font-cond text-[24px] font-bold">Additional Resources</h3>
            <ul>
              <li>
                <a href="https://infrastructurereportcard.org/" target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
                  ASCE Infrastructure Report Card
                </a>
                — Overall infrastructure condition assessment
              </li>
              <li>
                <a href="https://artbabridgereport.org/" target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
                  ARTBA Bridge Report
                </a>
                — American Road & Transportation Builders Association analysis
              </li>
              <li>
                <a href="https://www.census.gov/data.html" target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-1 underline-offset-2 hover:text-pencil">
                  U.S. Census Bureau Data
                </a>
                — Geographic and demographic data
              </li>
            </ul>
          </div>
        </section>

        {/* Questions */}
        <section className="mt-12 border-t-2 border-ink pt-8">
          <h2 className="m-0 mb-3 font-cond text-[28px] font-bold">Questions about our methodology?</h2>
          <p className="mb-4 text-lg text-ink-2">
            If you have questions about our data sources, processing methods, or how we present information, we&apos;d love to hear from you.
          </p>
          <Link
            href="/contact"
            className="font-cond text-[22px] font-bold text-ink underline decoration-1 underline-offset-4 hover:text-pencil"
         >
            Contact Us
          </Link>
        </section>
      </article>
      </main>
    </>
  );
}
