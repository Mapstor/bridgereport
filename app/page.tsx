import Link from '@/components/Link';
import { getNational, getAllStates, getBridgeRanking, formatNumber, formatPct } from '@/lib/data';
import { getInkMap } from '@/lib/inkmap';
import { statePaths } from '@/lib/albers';
import DataSourceFooter from '@/components/DataSourceFooter';
import InkMap from '@/components/look/InkMap';
import Counter from '@/components/look/Counter';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass } from '@/components/look/Sheet';
import { RatingRuler, ConditionSplit } from '@/components/look/Ratings';
import type { Metadata } from 'next';

// Lazy load the pie chart (client component with Recharts)
export const metadata: Metadata = {
  title: 'US Bridge Conditions: 624,193 Bridges Rated (2025 Inventory)',
  description:
    'Condition ratings for all 624,193 US highway bridges in the 2025 National Bridge Inventory, by state, city and bridge, with the worst-rated, longest and busiest.',
  alternates: {
    canonical: 'https://www.bridgereport.org',
  },
  openGraph: {
    title: 'US Bridge Conditions: 624,193 Bridges Rated (2025 Inventory)',
    description:
      'Condition ratings for all 624,193 US highway bridges in the 2025 National Bridge Inventory, by state, city and bridge, with the worst-rated, longest and busiest.',
    type: 'website',
    url: 'https://www.bridgereport.org',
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
    title: 'US Bridge Conditions: 624,193 Bridges Rated (2025 Inventory)',
    description: 'Condition ratings for all 624,193 US highway bridges in the 2025 National Bridge Inventory.',
    images: ['/og-image.png'],
  },
};

// JSON-LD structured data — Organization + WebSite (with SearchAction) are emitted
// by the root layout via SiteWideJsonLd. The homepage only adds the Dataset entity.
function JsonLd() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    '@id': 'https://www.bridgereport.org/#dataset',
    name: 'US National Bridge Inventory Data',
    description: 'The 624,193 highway bridges of the 2025 National Bridge Inventory with their condition ratings, size, age and traffic.',
    url: 'https://www.bridgereport.org',
    license: 'https://www.usa.gov/government-works',
    creator: {
      '@type': 'GovernmentOrganization',
      name: 'Federal Highway Administration',
      url: 'https://www.fhwa.dot.gov/',
    },
    temporalCoverage: '2025',
    spatialCoverage: {
      '@type': 'Place',
      name: 'United States of America',
    },
    variableMeasured: [
      'Bridge condition ratings',
      'Structural deficiency status',
      'Average daily traffic',
      'Year built',
      'Construction materials',
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}

const NAME_TO_ABBR: Record<string, string> = {};

function Index({ items }: { items: { href: string; title: string; text: string }[] }) {
  return (
    <ul className="m-0 grid list-none grid-cols-1 gap-x-12 p-0 md:grid-cols-2">
      {items.map((it) => (
        <li key={it.href} className="border-b border-rule py-4">
          <Link href={it.href} className="font-cond text-[26px] font-bold underline decoration-1 underline-offset-4 hover:text-pencil">
            {it.title}
          </Link>
          <p className="m-0 mt-1 text-[17px] leading-normal text-ink-2">{it.text}</p>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  const national = getNational();
  const allStates = getAllStates();
  const oldestYear = national?.oldestYear;
  // lowest-rated first, among bridges the inventory files as carrying traffic (item 41 A, B, D, P, R)
  const worst = getBridgeRanking('worst_condition')
    .filter((b) => !!b.status && 'ABDPR'.includes(b.status))
    .slice(0, 10);
  if (!national) {
    return <p className="p-10 text-ink-2">Error loading national data</p>;
  }
  for (const st of allStates) NAME_TO_ABBR[st.stateName] = st.state;

  const map = getInkMap('US');
  const regions = map
    ? statePaths(map.project, 0.8, (n) => !['Alaska', 'Hawaii', 'Puerto Rico'].includes(n) && !!NAME_TO_ABBR[n]).map((r) => {
        const st = allStates.find((x) => x.stateName === r.name)!;
        return { key: st.state, d: r.d, href: `/state/${st.state.toLowerCase()}`, title: `${r.name}: ${formatNumber(st.total)} bridges, ${formatPct(st.poorPct)} rated poor` };
      })
    : [];
  const states = [...allStates].filter((x) => x.total > 0).sort((a, b) => b.poorPct - a.poorPct);
  const maxPct = Math.max(...states.map((x) => x.poorPct));
  const avgAge = new Date().getFullYear() - national.avgYearBuilt;
  const lead = states[0];

  return (
    <>
      <JsonLd />
      <PageHead
        crumbs={[]}
        title={
          <>
            America has {formatNumber(national.total)} highway bridges. {formatNumber(national.poor)} of them are rated poor.
          </>
        }
        lede={
          <p className="m-0">
            That is {formatPct(national.poorPct)}. Every dot below is one bridge in the 2025 National Bridge Inventory; the red pencil marks the ones
            rated poor, 4 or lower on the federal 0–9 scale. Select a state for its report.
          </p>
        }
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
          <Counter value={national.poor} name="usPoor" className="text-[56px] leading-none text-pencil md:text-[88px]" label={`${formatNumber(national.poor)} bridges rated poor`} />
          <span className="text-[24px] text-pencil md:text-[32px]">rated poor</span>
          <span className="text-[20px] font-semibold text-ink-2 md:text-[24px]">of {formatNumber(national.total)}</span>
        </div>
        {map && (
          <figure className="m-0 flex flex-col gap-3">
            <InkMap map={map} priority regions={regions} alt={`Map of the contiguous United States with each of ${formatNumber(map.mapped)} mapped highway bridges as a dot; the ${formatNumber(map.poor)} rated poor are red, thickest across Iowa, Pennsylvania and the Plains.`} />
            <figcaption className="text-[15px] text-ink-2">
              {formatNumber(map.mapped)} bridges in the 48 contiguous states and D.C.; <TextLink href="/state/ak">Alaska</TextLink>,{' '}
              <TextLink href="/state/hi">Hawaii</TextLink> and <TextLink href="/state/pr">Puerto Rico</TextLink> have their own maps.
            </figcaption>
          </figure>
        )}
        <ConditionSplit good={national.good} fair={national.fair} poor={national.poor} poorHref="/worst-condition-bridges" />
      </PageHead>

      <Band title="Look up a bridge">
        <Index
          items={[
            { href: '/bridges-near-me', title: 'Bridges near me', text: 'The highway bridges closest to where you are, with their latest ratings.' },
            { href: '/rankings', title: 'States ranked', text: 'Every state by the share of its bridges rated poor.' },
            { href: '/worst-condition-bridges', title: 'Worst condition', text: 'The lowest-rated bridges in the country.' },
            { href: '/methodology', title: 'How the ratings work', text: 'What inspectors score, and what good, fair and poor mean.' },
          ]}
        />
      </Band>

      <Band
        title="States by share rated poor"
        lede={
          <p className="m-0">
            {lead.stateName} has the highest share, {formatPct(lead.poorPct)}. Select a state for its bridges, counties and worst-rated list.
          </p>
        }
      >
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={tableClass} style={{ minWidth: 640 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '26%' }}>State</th>
                <th scope="col" style={{ width: '16%', textAlign: 'right' }}>Bridges</th>
                <th scope="col" style={{ width: '14%', textAlign: 'right' }}>Rated poor</th>
                <th scope="col" style={{ width: '44%' }}>Share poor</th>
              </tr>
            </thead>
            <tbody>
              {states.map((st) => (
                <tr key={st.state}>
                  <th scope="row" style={{ fontWeight: 600 }}>
                    <Link href={`/state/${st.state.toLowerCase()}`} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                      {st.stateName}
                    </Link>
                  </th>
                  <td style={{ textAlign: 'right' }}>{formatNumber(st.total)}</td>
                  <td style={{ textAlign: 'right' }}>{formatNumber(st.poor)}</td>
                  <td>
                    <span className="flex items-center gap-3">
                      <span className="block h-[3px]" aria-hidden="true" style={{ width: `${((st.poorPct / maxPct) * 75).toFixed(1)}%`, minWidth: 2, background: st.poorPct > national.poorPct ? '#c62828' : '#17212b' }} />
                      <span className="font-cond text-lg font-bold tabular-nums">{formatPct(st.poorPct)}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="m-0 text-[15px] text-ink-2">Red: above the national share of {formatPct(national.poorPct)}.</p>
      </Band>

      <Band title="Record bridges">
        <Index
          items={[
            { href: '/longest-bridges', title: 'Longest bridges', text: 'The 500 longest, drawn to one scale. The Lake Pontchartrain Causeway leads at 24.1 miles.' },
            { href: '/longest-span-bridges', title: 'Longest spans', text: 'The longest stretches between two supports, led by the Verrazzano-Narrows.' },
            { href: '/most-trafficked-bridges', title: 'Most trafficked', text: 'The bridges that carry the most vehicles a day.' },
            { href: '/oldest-bridges', title: 'Oldest bridges', text: `The 500 oldest in the inventory, back to ${oldestYear}.` },
            { href: '/historic-bridges', title: 'Historic bridges', text: 'Bridges on the National Register of Historic Places.' },
            { href: '/covered-bridges', title: 'Covered bridges', text: 'Timber truss and arch bridges, the inventory’s nearest match to covered bridges.' },
          ]}
        />
      </Band>

      <Band
        title="Lowest-rated bridges still carrying traffic"
        lede={
          <p className="m-0">
            Most bridges rated 0 or 1 are closed or bypassed by a temporary bridge. These are the lowest-rated that the inventory files as open or load-posted.{' '}
            <TextLink href="/worst-condition-bridges">The full list</TextLink>
          </p>
        }
      >
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={tableClass} style={{ minWidth: 760 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '5%' }}>No.</th>
                <th scope="col" style={{ width: '45%' }}>Bridge</th>
                <th scope="col" style={{ width: '18%' }}>State</th>
                <th scope="col" style={{ width: '12%', textAlign: 'right' }}>Rating</th>
                <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Built</th>
                <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Vehicles a day</th>
              </tr>
            </thead>
            <tbody>
              {worst.map((b, i) => (
                <tr key={b.id}>
                  <td>{i + 1}</td>
                  <th scope="row" style={{ fontWeight: 600 }}>
                    <Link href={`/bridge/${b.state.toLowerCase()}/${encodeURIComponent(b.id)}`} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                      {b.facilityCarried}
                      <span className="font-normal text-ink-2"> over {b.featuresIntersected}</span>
                    </Link>
                  </th>
                  <td>{b.stateName}</td>
                  <td style={{ textAlign: 'right', color: '#c62828', fontWeight: 700 }}>{b.lowestRating ?? '—'}</td>
                  <td style={{ textAlign: 'right' }}>{b.yearBuilt ?? '—'}</td>
                  <td style={{ textAlign: 'right' }}>{b.adt ? formatNumber(b.adt) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>

      <Band title="How the bridges rate" lede={<p className="m-0">Each bridge counted once, at the lowest of its deck, superstructure and substructure ratings (or its culvert rating).</p>}>
        <RatingRuler distribution={national.ratingDistribution} label="Bar chart of US highway bridges by lowest condition rating from 0 to 9" />
      </Band>

      <Band panel title="General notes">
        <Notes
          items={[
            <>
              The average US highway bridge was built in <Fig>{national.avgYearBuilt}</Fig>, about {avgAge} years ago.
            </>,
            <>
              The oldest still in the inventory dates from <Fig>{oldestYear}</Fig>.
            </>,
            <>
              A bridge carries <Fig>{formatNumber(national.avgAdt)}</Fig> vehicles a day on average.
            </>,
            <>
              States file a record for every public highway bridge with an opening over 20 feet; most are inspected at least every 24 months.
            </>,
          ]}
        />
      </Band>

      <Band title="About this site">
        <div className="flex max-w-[860px] flex-col gap-4 text-lg leading-relaxed text-ink-2">
          <p className="m-0">
            BridgeReport.org publishes the Federal Highway Administration&apos;s National Bridge Inventory as pages for each state, place and long
            bridge, with every figure read from the inventory itself. Ratings are the inspectors&apos;; the drawings and maps are ours.
          </p>
          <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
            <TextLink href="/methodology">Methodology</TextLink>
            <TextLink href="/about">About</TextLink>
          </p>
        </div>
      </Band>

      <TitleBlock drawing="U.S. highway bridges" sheet={formatNumber(national.total)} scale="Map not to scale" />
      <DataSourceFooter />
    </>
  );
}
