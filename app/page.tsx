import Link from '@/components/Link';
import { getNational, getAllStates, getBridgeRanking, formatNumber, formatPct } from '@/lib/data';
import { citiesOf, cityPath } from '@/lib/cities';
import { allFamous, famousPath, longText } from '@/lib/famous';
import { pageMeta } from '@/lib/page-meta';
import { recordTitle } from '@/lib/record-rows';
import { bridgePath } from '@/lib/urls';
import { getInkMap } from '@/lib/inkmap';
import { statePaths } from '@/lib/albers';
import { allCovered } from '@/lib/covered';
import DataSourceFooter from '@/components/DataSourceFooter';
import SearchBox from '@/components/SearchBox';
import InkMap from '@/components/look/InkMap';
import Counter from '@/components/look/Counter';
import { PageHead, Band, Notes, Fig, TitleBlock, TextLink, tableClass, hide } from '@/components/look/Sheet';
import { RatingRuler, ConditionSplit } from '@/components/look/Ratings';
import type { Metadata } from 'next';

export const metadata: Metadata = pageMeta({
  title: 'Bridge Reports: Condition Ratings of All 624,193 US Bridges',
  description: 'Condition rating, length, age and traffic of every US highway bridge, from the 2025 National Bridge Inventory. By state, city and name, with the longest and worst.',
  url: 'https://www.bridgereport.org',
});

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

// bridges people look up by name, with the record that holds the main span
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
  const avgAge = 2026 - national.avgYearBuilt;
  const lead = states.find((x) => !['VI', 'PR', 'GU'].includes(x.state)) ?? states[0];
  const known = allFamous().slice(0, 30);
  const cities = allStates.flatMap((x) => citiesOf(x.state).slice(0, 12)).sort((a, b) => b.total - a.total).slice(0, 36);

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
        <SearchBox id="home-search" />
        <Index
          items={[
            { href: '/bridges-near-me', title: 'Bridges near me', text: 'The famous, covered and historic bridges around you, and the 50 closest of any kind.' },
            { href: '/national-bridge-inventory', title: 'National Bridge Inventory lookup', text: 'Find the federal record of any bridge by state, road or water, and read what its fields mean.' },
            { href: '/rankings', title: 'Number of bridges by state', text: 'Which state has the most bridges, and the most for its population.' },
            { href: '/methodology', title: 'Bridge condition ratings', text: 'What inspectors score from 0 to 9, and what good, fair and poor mean.' },
          ]}
        />
      </Band>

      <Band
        title="States by share rated poor"
        lede={
          <p className="m-0">
            {lead.stateName} has the highest share of the 50 states, {formatPct(lead.poorPct)}. Select a state for its bridges, counties and worst-rated list.
          </p>
        }
      >
        <div className="overflow-x-auto border-t-2 border-ink">
          <table className={`${tableClass} ${hide(3)}`} style={{ minWidth: 640 }}>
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
                      {st.state === 'DC' ? 'Washington, D.C.' : st.stateName}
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

      <Band title="National lists">
        <Index
          items={[
            { href: '/famous-bridges', title: 'Famous bridges', text: `The Golden Gate, the Brooklyn and ${allFamous().length - 2} more: how long, how tall, how old, and how they rated.` },
            { href: '/compare-bridges', title: 'Compare two bridges', text: 'Golden Gate or Mackinac? Pick any two famous ones and see them drawn over each other at one scale.' },
            { href: '/tallest-bridges', title: 'Tallest and highest bridges', text: 'Towers and canyon crossings side by side, drawn to one scale.' },
            { href: '/scariest-bridges', title: 'Scariest bridges in America', text: 'Thirty over water, ranked by height, length and lanes. Pick what scares you and the list reorders.' },
            { href: '/longest-bridges', title: 'Longest bridges in the US', text: 'The 100 longest, drawn to one scale. The Lake Pontchartrain Causeway leads at 24.1 miles.' },
            { href: '/longest-span-bridges', title: 'Longest suspension bridges', text: 'The 100 longest spans: suspension, cable-stayed, arch and truss.' },
            { href: '/most-trafficked-bridges', title: 'Busiest bridges', text: 'The 500 that carry the most vehicles a day.' },
            { href: '/worst-condition-bridges', title: 'Worst bridges in America', text: 'Every bridge rated 0 to 3, and the ones still open to traffic.' },
            { href: '/oldest-bridges', title: 'Oldest bridges in America', text: `The 500 oldest, back to ${oldestYear}, and the oldest in every state.` },
            { href: '/historic-bridges', title: 'Historic bridges', text: 'Bridges on the National Register of Historic Places, by state.' },
            { href: '/covered-bridges', title: 'Covered bridges by state', text: `All ${allCovered().length} still standing, mapped, with names, ages and a search for the ones near you.` },
            { href: '/rivers', title: 'Bridges by river', text: 'Every road bridge over the Mississippi, the Ohio, the Hudson and nine more, in order from source to mouth.' },
            { href: '/florida-keys-bridges', title: 'Florida Keys bridges', text: 'All 42 on the road to Key West, mile by mile, with Seven Mile Bridge drawn to scale.' },
            { href: '/oregon-coast-bridges', title: 'Oregon Coast bridges', text: 'The big ones on US 101 from Astoria to Brookings, McCullough\'s landmarks among them.' },
            { href: '/big-sur-bridges', title: 'Big Sur bridges', text: 'Bixby, Rocky Creek and the other 42 on Highway 1, and the seven concrete arches at one scale.' },
            { href: '/us-bridge-statistics', title: 'US bridge statistics', text: 'If America had 100 bridges: how many are poor, old, short, over water. Every national figure in one place.' },
            { href: '/types-of-bridges', title: 'Types of bridges', text: 'Suspension, truss, arch, drawbridges and the rest: how each one works, with its parts drawn and where they stand.' },
          ]}
        />
      </Band>

      <Band title="Famous bridges" lede={<p className="m-0">How long, how tall and how old, with the last inspection. <TextLink href="/famous-bridges">All {allFamous().length}, best known first</TextLink></p>}>
        <ul className="m-0 list-none gap-x-10 p-0 sm:columns-2 lg:columns-3">
          {known.map((f) => (
            <li key={f.slug} className="flex break-inside-avoid items-baseline justify-between gap-4 border-b border-rule py-2 text-[17px]">
              <a href={famousPath(f)} className="font-semibold underline decoration-1 underline-offset-2 hover:text-pencil">
                {f.call}
              </a>
              <span className="flex-none text-right tabular-nums text-ink-2">{longText(f.length).replace(' feet', ' ft').replace(' miles', ' mi')}</span>
            </li>
          ))}
        </ul>
      </Band>

      <Band title="Cities with the most bridges" lede={<p className="m-0">Highway bridges and large culverts inside the city limits. Select a city for its map, its longest and its lowest-rated bridges. <TextLink href="/cities-with-the-most-bridges">The top 100, and where Pittsburgh stands</TextLink></p>}>
        <ul className="m-0 list-none gap-x-10 p-0 sm:columns-2 lg:columns-3">
          {cities.map((c) => (
            <li key={`${c.state}${c.slug}`} className="flex break-inside-avoid items-baseline justify-between gap-3 border-b border-rule py-1.5 text-[17px]">
              <span>
                <a href={cityPath(c)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                  {c.name}
                </a>
                {c.state !== 'DC' && <span className="text-ink-3">, {c.state}</span>}
              </span>
              <span className="tabular-nums text-ink-2">{formatNumber(c.total)}</span>
            </li>
          ))}
        </ul>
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
          <table className={`${tableClass} ${hide(3, 5)}`} style={{ minWidth: 760 }}>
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
                    <a href={bridgePath(b.id)} className="underline decoration-1 underline-offset-2 hover:text-pencil">
                      {recordTitle(b)}
                    </a>
                    <span className="block text-[14px] font-normal text-ink-3 sm:hidden">{b.stateName}</span>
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
